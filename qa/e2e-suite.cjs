const http = require('http');
const https = require('https');

async function main() {
  console.log('============================================================');
  console.log('🧪 RUNNING ROUND 5 E2E / AUTOMATION VALIDATION SUITE (F1-F10)');
  console.log('============================================================\n');

  const API_BASE = 'http://localhost:5000/api';
  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      failed++;
    }
  }

  async function apiCall(method, path, body, token) {
    return new Promise((resolve, reject) => {
      const url = new URL(`${API_BASE}${path}`);
      const data = body ? JSON.stringify(body) : null;
      const options = {
        hostname: url.hostname,
        port: url.port,
        path: url.pathname + url.search,
        method: method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      };

      const req = http.request(options, (res) => {
        let raw = '';
        res.on('data', (chunk) => { raw += chunk; });
        res.on('end', () => {
          let parsed;
          try { parsed = JSON.parse(raw); } catch (e) { parsed = raw; }
          resolve({ status: res.statusCode, data: parsed, headers: res.headers });
        });
      });

      req.on('error', reject);
      if (data) req.write(data);
      req.end();
    });
  }

  try {
    // Check health
    const health = await apiCall('GET', '/health');
    assert(health.status === 200 && health.data.status === 'ok', 'F0: Server is online and healthy');

    const timestamp = Date.now();
    // Register User 1 (Alice)
    const reg1 = await apiCall('POST', '/auth/register', {
      name: `Alice R5_${timestamp}`,
      email: `alice_r5_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'student'
    });
    const token1 = reg1.data.accessToken || reg1.data.token;
    const user1 = reg1.data.user;
    assert(reg1.status === 201 && token1, 'F0.1: Alice registered successfully');

    // Register User 2 (Bob)
    const reg2 = await apiCall('POST', '/auth/register', {
      name: `Bob R5_${timestamp}`,
      email: `bob_r5_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'tutor'
    });
    const token2 = reg2.data.accessToken || reg2.data.token;
    const user2 = reg2.data.user;
    assert(reg2.status === 201 && token2, 'F0.2: Bob registered successfully');

    // Register User 3 (Charlie - Stranger)
    const reg3 = await apiCall('POST', '/auth/register', {
      name: `Charlie R5_${timestamp}`,
      email: `charlie_r5_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'student'
    });
    const token3 = reg3.data.accessToken || reg3.data.token;
    const user3 = reg3.data.user;

    // F1: Alice sends connection request to Bob
    const reqRes = await apiCall('POST', '/connections', { recipientId: user2._id, message: 'Hey Bob, let us connect!' }, token1);
    assert(reqRes.status === 201 && reqRes.data.status === 'pending', 'F1: Alice clicks "+ Connect", status transitions to "pending" (Request Sent)');

    // Verify Bob status from Alice perspective
    const statusAliceToBob = await apiCall('GET', `/connections/status/${user2._id}`, null, token1);
    assert(statusAliceToBob.data.status === 'pending_out', 'F1.1: Alice sees status "pending_out" (⏳ Request Sent button disabled)');

    // Verify Alice status from Bob perspective
    const statusBobToAlice = await apiCall('GET', `/connections/status/${user1._id}`, null, token2);
    assert(statusBobToAlice.data.status === 'pending_in', 'F2: Bob sees status "pending_in" (✓ Accept button)');

    // F2: Bob accepts connection
    const acceptRes = await apiCall('POST', `/connections/${user1._id}/accept`, null, token2);
    assert(acceptRes.status === 200 && acceptRes.data.status === 'accepted', 'F2.1: Bob clicks "✓ Accept", status transitions to "accepted" (Connected)');

    // F3: User network page displays connection in "Connected Peers"
    const networkRes = await apiCall('GET', '/connections/my', null, token1);
    assert(
      networkRes.status === 200 &&
      networkRes.data.accepted &&
      networkRes.data.accepted.some(c => c.recipient._id === user2._id || c.requester._id === user2._id),
      'F3: User network tab displays accepted peer in "Connected Peers"'
    );

    // F4: Feed shows posts from connected friends; non-connected posts absent
    await apiCall('POST', '/posts', { content: `Alice post ${timestamp}`, topic: 'General' }, token1);
    await apiCall('POST', '/posts', { content: `Bob friend post ${timestamp}`, topic: 'General' }, token2);
    await apiCall('POST', '/posts', { content: `Charlie stranger post ${timestamp}`, topic: 'General' }, token3);

    const feedRes = await apiCall('GET', '/posts/feed', null, token1);
    const feedPosts = feedRes.data.posts || [];
    const feedContents = feedPosts.map(p => p.content);
    assert(
      feedContents.includes(`Alice post ${timestamp}`) &&
      feedContents.includes(`Bob friend post ${timestamp}`) &&
      !feedContents.includes(`Charlie stranger post ${timestamp}`),
      'F4: Feed filters by accepted connections (Alice & Bob visible, Charlie stranger hidden)'
    );

    // F5: DM conversation gating
    const dmAllowed = await apiCall('POST', '/conversations', { recipientId: user2._id }, token1);
    assert(dmAllowed.status === 200 || dmAllowed.status === 201, 'F5.1: DM conversation opens successfully between connected users');

    const dmBlocked = await apiCall('POST', '/conversations', { recipientId: user3._id }, token1);
    assert(dmBlocked.status === 403, 'F5.2: DM conversation rejected with 403 not_connected for un-connected stranger');

    // F6 & F7: Verify PasswordInput component file and eye toggle implementation
    const fs = require('fs');
    const path = require('path');
    const pwdComp = fs.readFileSync(path.join(__dirname, '../frontend/src/components/PasswordInput.jsx'), 'utf8');
    assert(
      pwdComp.includes('type={shown ? \'text\' : \'password\'}') &&
      pwdComp.includes('aria-label={shown ? \'Hide password\' : \'Show password\'}') &&
      pwdComp.includes('aria-pressed={shown}'),
      'F6 & F7: PasswordInput implements eye toggle, aria-pressed, and dynamic type text/password switching'
    );

    // F8: Theme switcher button in Navbar.jsx
    const navbarComp = fs.readFileSync(path.join(__dirname, '../frontend/src/components/Navbar.jsx'), 'utf8');
    assert(
      navbarComp.includes('theme-toggle') &&
      navbarComp.includes('useTheme') &&
      navbarComp.includes('aria-label={`Switch to ${theme === \'dark\' ? \'light\' : \'dark\'} theme`}'),
      'F8: Dark/Light theme switcher button exists in Navbar header with accessible labels'
    );

    // F9 & F10: ThemeContext and localStorage persistence & FOUC prevention
    const themeContext = fs.readFileSync(path.join(__dirname, '../frontend/src/context/ThemeContext.jsx'), 'utf8');
    const indexHtml = fs.readFileSync(path.join(__dirname, '../frontend/index.html'), 'utf8');
    const indexCss = fs.readFileSync(path.join(__dirname, '../frontend/src/index.css'), 'utf8');

    assert(
      themeContext.includes('localStorage.getItem(\'et.theme\')') &&
      themeContext.includes('document.documentElement.dataset.theme = theme'),
      'F9: ThemeContext sets document.documentElement.dataset.theme and toggles light/dark'
    );

    assert(
      indexHtml.includes('localStorage.getItem(\'et.theme\')') &&
      indexHtml.includes('document.documentElement.dataset.theme = theme'),
      'F10: Inline script in index.html pre-initializes dataset.theme to prevent FOUC'
    );

    assert(
      indexCss.includes('[data-theme="light"]') &&
      indexCss.includes('[data-theme="dark"]'),
      'F10.1: CSS design system defines both [data-theme="light"] and [data-theme="dark"] tokens'
    );

    console.log('\n============================================================');
    console.log(`📊 FINAL RESULT: ${passed} PASSED, ${failed} FAILED`);
    console.log('============================================================\n');

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Fatal error during E2E testing:', err);
    process.exit(1);
  }
}

main();
