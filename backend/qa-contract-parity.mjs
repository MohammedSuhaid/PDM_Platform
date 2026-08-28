import fs from 'fs';
import path from 'path';

async function runContractParity() {
  console.log('============================================================');
  console.log('🔗 RUNNING PHASE 2: ENDPOINT & CONTRACT PARITY MATRIX');
  console.log('============================================================\n');

  const routesDir = path.resolve('src', 'routes');
  const routeFiles = fs.readdirSync(routesDir).filter((f) => f.endsWith('.js'));

  const routeMounts = {
    'authRoutes.js': '/api/auth',
    'userRoutes.js': '/api/users',
    'explanationRoutes.js': '/api/explanations',
    'tutoringRoutes.js': '/api/tutoring',
    'tokenRoutes.js': '/api/tokens',
    'postRoutes.js': '/api/posts',
    'messageRoutes.js': '/api/messages',
    'connectionRoutes.js': '/api/connections',
    'examRoutes.js': '/api/exams',
    'analyticsRoutes.js': '/api/analytics',
    'adminRoutes.js': '/api/admin'
  };

  const backendEndpoints = [
    { method: 'GET', path: '/healthz/liveness', auth: false },
    { method: 'GET', path: '/healthz/readiness', auth: false },
    { method: 'GET', path: '/api/health', auth: false }
  ];

  for (const file of routeFiles) {
    const mount = routeMounts[file];
    if (!mount) continue;

    const content = fs.readFileSync(path.join(routesDir, file), 'utf-8');
    const lines = content.split('\n');
    let routerProtected = content.includes('router.use(protect)');

    for (const line of lines) {
      const match = line.match(/router\.(get|post|put|delete|patch)\(\s*['"]([^'"]+)['"](.*)\)/);
      if (match) {
        const method = match[1].toUpperCase();
        let subPath = match[2];
        const rest = match[3];

        const isAuth = routerProtected || rest.includes('protect');
        const fullPath = subPath === '/' ? mount : `${mount}${subPath}`;

        backendEndpoints.push({
          method,
          path: fullPath,
          auth: isAuth,
          file: `backend/src/routes/${file}`
        });

        // Special alias for messageRoutes also mounted at /api/conversations
        if (file === 'messageRoutes.js') {
          const convPath = subPath === '/' ? '/api/conversations' : `/api/conversations${subPath}`;
          backendEndpoints.push({
            method,
            path: convPath,
            auth: isAuth,
            file: `backend/src/routes/${file}`
          });
        }
      }
    }
  }

  // Scan frontend calls
  const frontendDir = path.resolve('..', 'frontend', 'src');
  function walkDir(dir) {
    let files = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        files = files.concat(walkDir(p));
      } else if (entry.name.endsWith('.jsx') || entry.name.endsWith('.js')) {
        files.push(p);
      }
    }
    return files;
  }

  const frontendFiles = walkDir(frontendDir);
  const frontendCalls = [];

  const apiCallRegex = /api\.(get|post|put|delete|patch)\(\s*([`'"])([^`'"]+)\2/g;
  const fetchCallRegex = /fetch\(\s*([`'"])([^`'"]+)\1/g;

  for (const file of frontendFiles) {
    const relFile = path.relative(path.resolve('..'), file).replace(/\\/g, '/');
    const content = fs.readFileSync(file, 'utf-8');

    let m;
    while ((m = apiCallRegex.exec(content)) !== null) {
      frontendCalls.push({
        method: m[1].toUpperCase(),
        path: m[3].split('?')[0].replace(/\$\{[^}]+\}/g, ':id'),
        rawUrl: m[3],
        file: relFile
      });
    }

    while ((m = fetchCallRegex.exec(content)) !== null) {
      frontendCalls.push({
        method: 'FETCH',
        path: m[2].split('?')[0].replace(/\$\{[^}]+\}/g, ':id'),
        rawUrl: m[2],
        file: relFile
      });
    }
  }

  console.log(`Backend Registered Endpoints: ${backendEndpoints.length}`);
  console.log(`Frontend API Client Invocations: ${frontendCalls.length}`);

  const parityResults = {
    totalBackendEndpoints: backendEndpoints.length,
    totalFrontendCalls: frontendCalls.length,
    backendEndpoints,
    frontendCalls
  };

  const outputPath = path.resolve('..', 'qa-reports', 'contract-parity-matrix.json');
  fs.writeFileSync(outputPath, JSON.stringify(parityResults, null, 2));
  console.log(`\nContract parity matrix written to ${outputPath}`);
}

runContractParity().catch(console.error);
