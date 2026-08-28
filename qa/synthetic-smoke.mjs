import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import fs from 'fs';
import path from 'path';

// Import backend app
import app from '../backend/src/app.js';
import User from '../backend/src/models/User.js';
import Explanation from '../backend/src/models/Explanation.js';
import Post from '../backend/src/models/Post.js';
import TutoringSession from '../backend/src/models/TutoringSession.js';
import Exam from '../backend/src/models/Exam.js';
import Connection from '../backend/src/models/Connection.js';

async function runSyntheticSmoke() {
  console.log('============================================================');
  console.log('🚀 INITIALIZING SYNTHETIC SMOKE RUN (PASS 3)');
  console.log('============================================================');

  const mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  const results = [];

  async function probe({ id, name, method, url, auth, body, expectedStatuses, notes }) {
    const req = request(app)[method.toLowerCase()](url);
    if (auth) req.set('Authorization', `Bearer ${auth}`);
    if (body !== undefined) req.send(body);

    const startTime = Date.now();
    let res;
    let errOccurred = false;
    let errorDetail = null;

    try {
      res = await req;
    } catch (e) {
      errOccurred = true;
      errorDetail = e.message;
    }
    const duration = Date.now() - startTime;

    const status = res ? res.status : 0;
    const passed = expectedStatuses ? expectedStatuses.includes(status) : status >= 200 && status < 400;

    const result = {
      id,
      name,
      method,
      url,
      status,
      expected: expectedStatuses,
      passed,
      durationMs: duration,
      payloadSent: body ? JSON.stringify(body).slice(0, 80) : 'none',
      notes: notes || '',
      responseSnippet: res ? JSON.stringify(res.body || res.text).slice(0, 100) : errorDetail
    };

    results.push(result);
    const icon = passed ? '✅' : '❌';
    console.log(`${icon} [${method} ${url}] -> Status: ${status} (${duration}ms) | ${name}`);
    return res;
  }

  // 1. System Health
  await probe({
    id: 'SYS-01',
    name: 'Liveness Probe',
    method: 'GET',
    url: '/healthz/liveness',
    expectedStatuses: [200]
  });

  await probe({
    id: 'SYS-02',
    name: 'Readiness Probe',
    method: 'GET',
    url: '/healthz/readiness',
    expectedStatuses: [200]
  });

  await probe({
    id: 'SYS-03',
    name: 'API Health Check',
    method: 'GET',
    url: '/api/health',
    expectedStatuses: [200]
  });

  // 2. Auth Endpoints
  // Empty body registration probe
  await probe({
    id: 'AUTH-01',
    name: 'Register with empty body (Validation check)',
    method: 'POST',
    url: '/api/auth/register',
    body: {},
    expectedStatuses: [400],
    notes: 'Must reject missing fields with 400, not 500'
  });

  // Valid registration: Student
  const regStudentRes = await probe({
    id: 'AUTH-02',
    name: 'Register valid student user',
    method: 'POST',
    url: '/api/auth/register',
    body: { name: 'Alice Student', email: 'alice.smoke@example.com', password: 'Password123!', role: 'student' },
    expectedStatuses: [201]
  });
  const studentToken = regStudentRes?.body?.accessToken;
  const studentUser = regStudentRes?.body?.user;

  // Valid registration: Tutor
  const regTutorRes = await probe({
    id: 'AUTH-03',
    name: 'Register valid tutor user',
    method: 'POST',
    url: '/api/auth/register',
    body: { name: 'Bob Tutor', email: 'bob.smoke@example.com', password: 'Password123!', role: 'tutor' },
    expectedStatuses: [201]
  });
  const tutorToken = regTutorRes?.body?.accessToken;
  const tutorUser = regTutorRes?.body?.user;

  // Valid registration: Admin
  const regAdminRes = await probe({
    id: 'AUTH-04',
    name: 'Register valid admin user',
    method: 'POST',
    url: '/api/auth/register',
    body: { name: 'Admin Charlie', email: 'admin.smoke@example.com', password: 'Password123!', role: 'admin' },
    expectedStatuses: [201]
  });
  const adminToken = regAdminRes?.body?.accessToken;

  // Unauth me check
  await probe({
    id: 'AUTH-05',
    name: 'GET /api/auth/me without token',
    method: 'GET',
    url: '/api/auth/me',
    expectedStatuses: [401]
  });

  // Auth me check
  await probe({
    id: 'AUTH-06',
    name: 'GET /api/auth/me with valid token',
    method: 'GET',
    url: '/api/auth/me',
    auth: studentToken,
    expectedStatuses: [200]
  });

  // 3. User Endpoints
  await probe({
    id: 'USER-01',
    name: 'GET /api/users/me',
    method: 'GET',
    url: '/api/users/me',
    auth: studentToken,
    expectedStatuses: [200]
  });

  await probe({
    id: 'USER-02',
    name: 'PUT /api/users/me (Update profile & skills)',
    method: 'PUT',
    url: '/api/users/me',
    auth: tutorToken,
    body: { bio: 'Expert in Computer Science algorithms', skillsTeach: ['Algorithms', 'Python'], skillsLearn: ['React'] },
    expectedStatuses: [200]
  });

  await probe({
    id: 'USER-03',
    name: 'GET /api/users/discovery (Tutor filter)',
    method: 'GET',
    url: '/api/users/discovery?role=tutor',
    auth: studentToken,
    expectedStatuses: [200]
  });

  await probe({
    id: 'USER-04',
    name: 'GET /api/users/:id (Public profile)',
    method: 'GET',
    url: `/api/users/${tutorUser._id}`,
    expectedStatuses: [200]
  });

  // 4. Connection Endpoints
  await probe({
    id: 'CONN-01',
    name: 'GET /api/connections/my',
    method: 'GET',
    url: '/api/connections/my',
    auth: studentToken,
    expectedStatuses: [200]
  });

  await probe({
    id: 'CONN-02',
    name: 'GET /api/connections/suggestions',
    method: 'GET',
    url: '/api/connections/suggestions',
    auth: studentToken,
    expectedStatuses: [200]
  });

  const connReqRes = await probe({
    id: 'CONN-03',
    name: 'POST /api/connections/request (Student -> Tutor)',
    method: 'POST',
    url: '/api/connections/request',
    auth: studentToken,
    body: { recipientId: tutorUser._id, relationshipRole: 'Student-Tutor' },
    expectedStatuses: [200, 201]
  });
  const connId = connReqRes?.body?._id;

  // Test the invert /respond route issue found in AST!
  await probe({
    id: 'CONN-04',
    name: 'PUT /api/connections/respond/:id (Registered Backend Route)',
    method: 'PUT',
    url: `/api/connections/respond/${connId || 'invalid'}`,
    auth: tutorToken,
    body: { action: 'accept' },
    expectedStatuses: [200, 404]
  });

  await probe({
    id: 'CONN-05',
    name: 'PUT /api/connections/:id/respond (Client Frontend Call from UserTimelinePage.jsx)',
    method: 'PUT',
    url: `/api/connections/${connId || 'invalid'}/respond`,
    auth: tutorToken,
    body: { action: 'accept' },
    expectedStatuses: [200],
    notes: 'Probes if frontend client route matches backend router'
  });

  // 5. Explanations & Rating Endpoints
  await probe({
    id: 'EXP-01',
    name: 'POST /api/explanations empty body check',
    method: 'POST',
    url: '/api/explanations',
    auth: tutorToken,
    body: {},
    expectedStatuses: [400],
    notes: 'Validation rejects missing content'
  });

  const expCreateRes = await probe({
    id: 'EXP-02',
    name: 'POST /api/explanations valid authoring',
    method: 'POST',
    url: '/api/explanations',
    auth: tutorToken,
    body: {
      title: 'Understanding Dijkstra Shortest Path Algorithm',
      content: 'Dijkstra algorithm uses priority queues to compute single-source shortest paths in weighted graphs with non-negative edge weights.',
      tags: ['Algorithms', 'Graphs'],
      difficulty: 'Intermediate'
    },
    expectedStatuses: [201]
  });
  const expId = expCreateRes?.body?._id;

  await probe({
    id: 'EXP-03',
    name: 'GET /api/explanations (Browse)',
    method: 'GET',
    url: '/api/explanations',
    expectedStatuses: [200]
  });

  await probe({
    id: 'EXP-04',
    name: 'GET /api/explanations/:id/summary (AI Takeaways)',
    method: 'GET',
    url: `/api/explanations/${expId}/summary`,
    expectedStatuses: [200]
  });

  await probe({
    id: 'EXP-05',
    name: 'GET /api/explanations/:id/quiz (AI Practice Quiz)',
    method: 'GET',
    url: `/api/explanations/${expId}/quiz`,
    expectedStatuses: [200]
  });

  await probe({
    id: 'EXP-06',
    name: 'POST /api/explanations/:id/rate (Multi-criteria review)',
    method: 'POST',
    url: `/api/explanations/${expId}/rate`,
    auth: studentToken,
    body: {
      overallScore: 5,
      rubricScores: { clarity: 5, depth: 4, structure: 5 },
      feedback: 'Very intuitive explanation of priority queues!'
    },
    expectedStatuses: [200, 201]
  });

  await probe({
    id: 'EXP-07',
    name: 'POST /api/explanations/:id/bookmark (Bookmark toggle)',
    method: 'POST',
    url: `/api/explanations/${expId}/bookmark`,
    auth: studentToken,
    expectedStatuses: [200]
  });

  await probe({
    id: 'EXP-08',
    name: 'GET /api/explanations/bookmarks/my',
    method: 'GET',
    url: '/api/explanations/bookmarks/my',
    auth: studentToken,
    expectedStatuses: [200]
  });

  // 6. Tutoring Session Endpoints
  const sessionReqRes = await probe({
    id: 'TUTOR-01',
    name: 'POST /api/tutoring/request (1-on-1 Session)',
    method: 'POST',
    url: '/api/tutoring/request',
    auth: studentToken,
    body: {
      tutorId: tutorUser._id,
      skill: 'Algorithms',
      scheduledTime: new Date(Date.now() + 86400000).toISOString(),
      durationMinutes: 60,
      status: 'pending'
    },
    expectedStatuses: [201]
  });
  const sessionId = sessionReqRes?.body?._id;

  await probe({
    id: 'TUTOR-02',
    name: 'GET /api/tutoring/sessions (Dynamic Calendar Fetch)',
    method: 'GET',
    url: '/api/tutoring/sessions',
    auth: studentToken,
    expectedStatuses: [200]
  });

  await probe({
    id: 'TUTOR-03',
    name: 'PUT /api/tutoring/sessions/:id/status (Mark scheduled)',
    method: 'PUT',
    url: `/api/tutoring/sessions/${sessionId}/status`,
    auth: tutorToken,
    body: { status: 'scheduled' },
    expectedStatuses: [200]
  });

  await probe({
    id: 'TUTOR-04',
    name: 'PUT /api/tutoring/sessions/:id/status (Mark completed + escrow transfer)',
    method: 'PUT',
    url: `/api/tutoring/sessions/${sessionId}/status`,
    auth: tutorToken,
    body: { status: 'completed' },
    expectedStatuses: [200]
  });

  await probe({
    id: 'TUTOR-05',
    name: 'POST /api/tutoring/sessions/:id/rate (Post-session rating + Elo)',
    method: 'POST',
    url: `/api/tutoring/sessions/${sessionId}/rate`,
    auth: studentToken,
    body: {
      targetUserId: tutorUser._id,
      rating: 5,
      rubricScores: { clarity: 5, depth: 5, structure: 5 },
      comments: 'Brilliant tutoring session!'
    },
    expectedStatuses: [200]
  });

  await probe({
    id: 'TUTOR-06',
    name: 'POST /api/tutoring/sessions/:id/joint-explanation',
    method: 'POST',
    url: `/api/tutoring/sessions/${sessionId}/joint-explanation`,
    auth: tutorToken,
    body: {
      title: 'Joint Study Notes: Dijkstra Implementation Pitfalls',
      content: 'Key pitfalls in Dijkstra: forgetting visited set, negative weights.',
      tags: ['Algorithms']
    },
    expectedStatuses: [201]
  });

  // 7. Token Economy Endpoints
  await probe({
    id: 'TOKEN-01',
    name: 'GET /api/tokens/history',
    method: 'GET',
    url: '/api/tokens/history',
    auth: tutorToken,
    expectedStatuses: [200]
  });

  await probe({
    id: 'TOKEN-02',
    name: 'POST /api/tokens/purchase (Privilege shop unlock)',
    method: 'POST',
    url: '/api/tokens/purchase',
    auth: tutorToken,
    body: { privilegeName: '✨ Highlighted Profile Badge', cost: 10 },
    expectedStatuses: [200]
  });

  // 8. Social Feed & Reels Endpoints
  await probe({
    id: 'POST-01',
    name: 'GET /api/posts/feed',
    method: 'GET',
    url: '/api/posts/feed',
    auth: studentToken,
    expectedStatuses: [200]
  });

  await probe({
    id: 'POST-02',
    name: 'GET /api/posts/reels',
    method: 'GET',
    url: '/api/posts/reels',
    expectedStatuses: [200]
  });

  const postCreateRes = await probe({
    id: 'POST-03',
    name: 'POST /api/posts (Publish micro-learning post)',
    method: 'POST',
    url: '/api/posts',
    auth: tutorToken,
    body: {
      title: 'Quick Tip: Big-O Space vs Time Tradeoffs',
      content: 'Always check if using hash maps introduces unwanted memory overhead.',
      topic: 'Algorithms'
    },
    expectedStatuses: [201]
  });
  const postId = postCreateRes?.body?._id;

  await probe({
    id: 'POST-04',
    name: 'POST /api/posts/:id/like',
    method: 'POST',
    url: `/api/posts/${postId}/like`,
    auth: studentToken,
    expectedStatuses: [200]
  });

  await probe({
    id: 'POST-05',
    name: 'POST /api/posts/:id/comment (Singular)',
    method: 'POST',
    url: `/api/posts/${postId}/comment`,
    auth: studentToken,
    body: { text: 'Great insight on space complexity!' },
    expectedStatuses: [200]
  });

  await probe({
    id: 'POST-06',
    name: 'POST /api/posts/:id/comments (Plural route from FEATURE_GUIDE.md)',
    method: 'POST',
    url: `/api/posts/${postId}/comments`,
    auth: studentToken,
    body: { text: 'Checking plural route parity' },
    expectedStatuses: [200, 201],
    notes: 'Probes if plural route is aliased'
  });

  await probe({
    id: 'POST-07',
    name: 'POST /api/posts/:id/share (Reshare with commentary)',
    method: 'POST',
    url: `/api/posts/${postId}/share`,
    auth: studentToken,
    body: { commentary: 'Sharing this essential tip with my study circle.' },
    expectedStatuses: [201]
  });

  // 9. Exams & Proctoring Endpoints
  const examCreateRes = await probe({
    id: 'EXAM-01',
    name: 'POST /api/exams (Create exam)',
    method: 'POST',
    url: '/api/exams',
    auth: tutorToken,
    body: {
      title: 'Algorithms Midterm Evaluation',
      description: 'Timed assessment on search and sort algorithms',
      durationMinutes: 45,
      questions: [
        {
          questionText: 'What is the worst-case time complexity of QuickSort?',
          options: ['O(N log N)', 'O(N^2)', 'O(N)', 'O(1)'],
          correctAnswer: 'O(N^2)',
          points: 10
        }
      ]
    },
    expectedStatuses: [201]
  });
  const examId = examCreateRes?.body?._id;

  await probe({
    id: 'EXAM-02',
    name: 'GET /api/exams',
    method: 'GET',
    url: '/api/exams',
    auth: studentToken,
    expectedStatuses: [200]
  });

  await probe({
    id: 'EXAM-03',
    name: 'POST /api/exams/:id/infraction (Singular)',
    method: 'POST',
    url: `/api/exams/${examId}/infraction`,
    auth: studentToken,
    body: { type: 'tab_switch', details: 'Window focus lost' },
    expectedStatuses: [200]
  });

  await probe({
    id: 'EXAM-04',
    name: 'POST /api/exams/:id/infractions (Plural from FEATURE_GUIDE.md)',
    method: 'POST',
    url: `/api/exams/${examId}/infractions`,
    auth: studentToken,
    body: { type: 'tab_switch', details: 'Testing plural route parity' },
    expectedStatuses: [200],
    notes: 'Probes if plural route is aliased'
  });

  await probe({
    id: 'EXAM-05',
    name: 'POST /api/exams/:id/submit',
    method: 'POST',
    url: `/api/exams/${examId}/submit`,
    auth: studentToken,
    body: { answers: { 0: 'O(N^2)' } },
    expectedStatuses: [200]
  });

  // 10. Analytics & GDPR
  await probe({
    id: 'ANALYTICS-01',
    name: 'GET /api/analytics/metrics',
    method: 'GET',
    url: '/api/analytics/metrics',
    auth: studentToken,
    expectedStatuses: [200]
  });

  await probe({
    id: 'ANALYTICS-02',
    name: 'GET /api/analytics/export-gdpr without auth (window.open behavior)',
    method: 'GET',
    url: '/api/analytics/export-gdpr',
    expectedStatuses: [200],
    notes: 'Probes if browser window.open succeeds without Bearer header'
  });

  await probe({
    id: 'ANALYTICS-03',
    name: 'GET /api/analytics/export-gdpr with auth token',
    method: 'GET',
    url: '/api/analytics/export-gdpr',
    auth: studentToken,
    expectedStatuses: [200]
  });

  // 11. Admin Moderation
  await probe({
    id: 'ADMIN-01',
    name: 'GET /api/admin/moderation-queue with student token (Forbidden check)',
    method: 'GET',
    url: '/api/admin/moderation-queue',
    auth: studentToken,
    expectedStatuses: [403]
  });

  await probe({
    id: 'ADMIN-02',
    name: 'GET /api/admin/moderation-queue with admin token',
    method: 'GET',
    url: '/api/admin/moderation-queue',
    auth: adminToken,
    expectedStatuses: [200]
  });

  await probe({
    id: 'ADMIN-03',
    name: 'POST /api/admin/flag/:id (Flag content)',
    method: 'POST',
    url: `/api/admin/flag/${expId}`,
    auth: studentToken,
    body: { reason: 'Requires clarification on edge cases' },
    expectedStatuses: [200]
  });

  // Summary & Write Output
  const total = results.length;
  const passedCount = results.filter((r) => r.passed).length;
  const failedCount = total - passedCount;

  console.log('============================================================');
  console.log(`📊 SYNTHETIC SMOKE RUN COMPLETE: ${passedCount}/${total} PASSED (${failedCount} FAILURES)`);
  console.log('============================================================');

  const reportPath = path.resolve('qa-reports', 'synthetic-smoke-results.json');
  fs.writeFileSync(reportPath, JSON.stringify({
    timestamp: new Date().toISOString(),
    total,
    passedCount,
    failedCount,
    results
  }, null, 2));

  console.log(`Telemetry recorded in ${reportPath}`);

  await mongoose.disconnect();
  await mongoServer.stop();
}

runSyntheticSmoke().catch((err) => {
  console.error('Fatal error during synthetic smoke run:', err);
  process.exit(1);
});
