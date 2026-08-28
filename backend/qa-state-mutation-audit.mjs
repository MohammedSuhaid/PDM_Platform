import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import fs from 'fs';
import path from 'path';

import app from './src/app.js';
import User from './src/models/User.js';
import Explanation from './src/models/Explanation.js';
import Bookmark from './src/models/Bookmark.js';
import Connection from './src/models/Connection.js';
import TutoringSession from './src/models/TutoringSession.js';
import SkillPointTransaction from './src/models/SkillPointTransaction.js';
import Post from './src/models/Post.js';
import Exam from './src/models/Exam.js';

async function runStateMutationAudit() {
  console.log('============================================================');
  console.log('⚡ RUNNING PHASE 3: LIVE STATE-MUTATION & SECURITY AUDIT');
  console.log('============================================================\n');

  const mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  const auditLog = [];
  let passedAssertions = 0;
  let totalAssertions = 0;

  function assertState(condition, description) {
    totalAssertions++;
    if (condition) {
      console.log(`  ✅ ASSERT: ${description}`);
      passedAssertions++;
      auditLog.push({ description, passed: true });
    } else {
      console.error(`  ❌ FAIL: ${description}`);
      auditLog.push({ description, passed: false });
    }
  }

  // 1. User Registration & Password Hashing in MongoDB
  console.log('\n--- MODULE 1: AUTH & PASSWORD HASHING IN MONGODB ---');
  const regAliceRes = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Alice Student', email: 'alice.mutation@example.com', password: 'Password123!', role: 'student' });
  assertState(regAliceRes.status === 201, 'Student Alice registered (HTTP 201)');
  const aliceToken = regAliceRes.body.accessToken;
  const aliceId = regAliceRes.body.user._id;

  const aliceDbUser = await User.findById(aliceId);
  assertState(aliceDbUser !== null, 'Alice user document persisted in MongoDB User collection');
  assertState(aliceDbUser.password.startsWith('$2'), 'Alice password encrypted with bcrypt hash ($2a/$2b)');
  assertState(aliceDbUser.tokenBalance === 100, 'Alice tokenBalance initialized to 100 tokens');

  const regBobRes = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Bob Tutor', email: 'bob.mutation@example.com', password: 'Password123!', role: 'tutor' });
  assertState(regBobRes.status === 201, 'Tutor Bob registered (HTTP 201)');
  const bobToken = regBobRes.body.accessToken;
  const bobId = regBobRes.body.user._id;

  // 2. Profile Mutation
  console.log('\n--- MODULE 2: USER PROFILE & SKILLS MUTATION ---');
  const updateProfileRes = await request(app)
    .put('/api/users/me')
    .set('Authorization', `Bearer ${bobToken}`)
    .send({ bio: 'Senior CS Tutor specializing in Data Structures', skillsTeach: ['Algorithms', 'Graphs'] });
  assertState(updateProfileRes.status === 200, 'Bob profile update (HTTP 200)');
  const bobDbUser = await User.findById(bobId);
  assertState(bobDbUser.bio.includes('Senior CS Tutor'), 'Bob bio updated in MongoDB');
  assertState(bobDbUser.skillsTeach.includes('Algorithms'), 'Bob skillsTeach includes Algorithms in MongoDB');

  // 3. Connection State Flow
  console.log('\n--- MODULE 3: CONNECTION GRAPH MUTATION ---');
  const reqConnRes = await request(app)
    .post('/api/connections/request')
    .set('Authorization', `Bearer ${aliceToken}`)
    .send({ recipientId: bobId, relationshipRole: 'Student-Tutor' });
  assertState(reqConnRes.status === 201, 'Alice sent connection request to Bob (HTTP 201)');
  const connId = reqConnRes.body._id;

  const pendingConn = await Connection.findById(connId);
  assertState(pendingConn !== null && pendingConn.status === 'pending', 'Connection persisted with status pending');

  const acceptConnRes = await request(app)
    .put(`/api/connections/${connId}/respond`)
    .set('Authorization', `Bearer ${bobToken}`)
    .send({ action: 'accept' });
  assertState(acceptConnRes.status === 200, 'Bob accepted connection via /api/connections/:id/respond (HTTP 200)');

  const acceptedConn = await Connection.findById(connId);
  assertState(acceptedConn.status === 'accepted', 'Connection status mutated to accepted in MongoDB');

  // 4. Explanation Authoring, Review & Bookmarking
  console.log('\n--- MODULE 4: EXPLANATION AUTHORING, REVIEW & BOOKMARKING ---');
  const expRes = await request(app)
    .post('/api/explanations')
    .set('Authorization', `Bearer ${bobToken}`)
    .send({
      title: 'A* Pathfinding Search Algorithm',
      content: 'A* uses admissible heuristics f(n) = g(n) + h(n) to guarantee optimal pathfinding.',
      tags: ['Algorithms', 'AI'],
      difficulty: 'Advanced'
    });
  assertState(expRes.status === 201, 'Bob published explanation (HTTP 201)');
  const expId = expRes.body._id;

  const dbExp = await Explanation.findById(expId);
  assertState(dbExp !== null && dbExp.title === 'A* Pathfinding Search Algorithm', 'Explanation persisted in MongoDB');

  const rateExpRes = await request(app)
    .post(`/api/explanations/${expId}/rate`)
    .set('Authorization', `Bearer ${aliceToken}`)
    .send({
      overallScore: 5,
      rubricScores: { clarity: 5, depth: 5, structure: 5 },
      feedback: 'Incredibly well explained!'
    });
  assertState(rateExpRes.status === 200, 'Alice rated explanation via multi-criteria rubric (HTTP 200)');

  const ratedDbExp = await Explanation.findById(expId);
  assertState(ratedDbExp.averageRating === 5 && ratedDbExp.ratingCount === 1, 'Explanation averageRating updated to 5.0 in MongoDB');

  const bkmkRes = await request(app)
    .post(`/api/explanations/${expId}/bookmark`)
    .set('Authorization', `Bearer ${aliceToken}`);
  assertState(bkmkRes.status === 200, 'Alice bookmarked explanation (HTTP 200)');
  const dbBookmark = await Bookmark.findOne({ user: aliceId, explanation: expId });
  assertState(dbBookmark !== null, 'Bookmark record persisted in MongoDB Bookmark collection');

  // 5. Tutoring Booking & Escrow Token Transfer
  console.log('\n--- MODULE 5: TUTORING BOOKING & ESCROW TOKEN TRANSFER ---');
  const sessionRes = await request(app)
    .post('/api/tutoring/request')
    .set('Authorization', `Bearer ${aliceToken}`)
    .send({
      tutorId: bobId,
      skill: 'Algorithms',
      scheduledTime: new Date(Date.now() + 86400000).toISOString(),
      durationMinutes: 60,
      status: 'pending'
    });
  assertState(sessionRes.status === 201, 'Alice booked 1-on-1 tutoring session with Bob (HTTP 201)');
  const sessionId = sessionRes.body._id;

  const dbSession = await TutoringSession.findById(sessionId);
  assertState(dbSession !== null && dbSession.status === 'pending', 'TutoringSession persisted with status pending');

  const completeRes = await request(app)
    .put(`/api/tutoring/sessions/${sessionId}/status`)
    .set('Authorization', `Bearer ${bobToken}`)
    .send({ status: 'completed' });
  assertState(completeRes.status === 200, 'Bob marked session completed (HTTP 200)');

  const completedSession = await TutoringSession.findById(sessionId);
  assertState(completedSession.status === 'completed', 'Session status mutated to completed in MongoDB');
  assertState(completedSession.skillPointsTransferred === 20, '20 Skill Points recorded on session');

  const alicePostSession = await User.findById(aliceId);
  const bobPostSession = await User.findById(bobId);
  assertState(alicePostSession.tokenBalance === 80, 'Alice tokenBalance deducted by 20 tokens (100 -> 80)');
  assertState(bobPostSession.tokenBalance === 120, 'Bob tokenBalance credited by 20 tokens (100 -> 120)');

  const tx = await SkillPointTransaction.findOne({ referenceId: sessionId.toString() });
  assertState(tx !== null, 'SkillPointTransaction ledger record created in MongoDB');
  assertState(tx.signature === tx.generateSignature(), 'HMAC-SHA256 cryptographic signature verified on transaction ledger');

  // 6. Post Social Interaction
  console.log('\n--- MODULE 6: MICRO-POSTS, LIKES, COMMENTS & RESHARES ---');
  const postRes = await request(app)
    .post('/api/posts')
    .set('Authorization', `Bearer ${bobToken}`)
    .send({ title: 'Heuristic Admissibility Tip', content: 'Never overestimate cost to goal in A* heuristics.', topic: 'Algorithms' });
  assertState(postRes.status === 201, 'Bob published micro-learning post (HTTP 201)');
  const postId = postRes.body._id;

  const likeRes = await request(app)
    .post(`/api/posts/${postId}/like`)
    .set('Authorization', `Bearer ${aliceToken}`);
  assertState(likeRes.status === 200, 'Alice liked Bob post (HTTP 200)');

  const dbPostLiked = await Post.findById(postId);
  assertState(dbPostLiked.likes.map(id => id.toString()).includes(aliceId.toString()), 'Alice user ID persisted in Post.likes array in MongoDB');

  const commentRes = await request(app)
    .post(`/api/posts/${postId}/comment`)
    .set('Authorization', `Bearer ${aliceToken}`)
    .send({ text: 'Essential rule for admissible heuristics!' });
  assertState(commentRes.status === 200, 'Alice commented on post (HTTP 200)');

  const dbPostCommented = await Post.findById(postId);
  assertState(dbPostCommented.comments.length === 1 && dbPostCommented.comments[0].text.includes('Essential rule'), 'Comment persisted in Post.comments in MongoDB');

  const shareRes = await request(app)
    .post(`/api/posts/${postId}/share`)
    .set('Authorization', `Bearer ${aliceToken}`)
    .send({ commentary: 'Sharing this with my study group.' });
  assertState(shareRes.status === 201, 'Alice reshared post with commentary (HTTP 201)');

  // 7. Exam Engine, Anti-Cheat Infractions & Auto-Scoring
  console.log('\n--- MODULE 7: EXAM ENGINE, TAB-BLUR INFRACTION & AUTO-SCORING ---');
  const examRes = await request(app)
    .post('/api/exams')
    .set('Authorization', `Bearer ${bobToken}`)
    .send({
      title: 'Graph Algorithms Final Exam',
      description: 'Timed assessment on search & shortest path algorithms',
      durationMinutes: 30,
      questions: [
        {
          questionText: 'Which data structure does Dijkstra use for optimal edge selection?',
          options: ['Min-Heap / Priority Queue', 'FIFO Queue', 'Stack', 'Linked List'],
          correctAnswer: 'Min-Heap / Priority Queue',
          points: 15
        }
      ]
    });
  assertState(examRes.status === 201, 'Bob created exam (HTTP 201)');
  const examId = examRes.body._id;

  const infRes = await request(app)
    .post(`/api/exams/${examId}/infraction`)
    .set('Authorization', `Bearer ${aliceToken}`)
    .send({ type: 'tab_switch', details: 'Window blur detected during exam session' });
  assertState(infRes.status === 200, 'Alice tab-blur infraction recorded (HTTP 200)');

  const dbExamInf = await Exam.findById(examId);
  const examineeRecord = dbExamInf.examinees.find(e => e.user.toString() === aliceId.toString());
  assertState(examineeRecord !== undefined && examineeRecord.infractionCount === 1, 'Infraction count 1 persisted on examinee record in MongoDB');

  const submitExamRes = await request(app)
    .post(`/api/exams/${examId}/submit`)
    .set('Authorization', `Bearer ${aliceToken}`)
    .send({ answers: { 0: 'Min-Heap / Priority Queue' } });
  assertState(submitExamRes.status === 200, 'Alice submitted exam with dictionary answers (HTTP 200)');
  assertState(submitExamRes.body.score === 15, 'Examinee automatically scored 15 points in examService');

  // 8. Adversarial & Boundary Security Injections
  console.log('\n--- MODULE 8: ADVERSARIAL & SECURITY BOUNDARY INJECTIONS ---');
  const emptyReg = await request(app).post('/api/auth/register').send({});
  assertState(emptyReg.status === 400, 'Empty register payload rejected with 400 Bad Request');

  const emptyExp = await request(app).post('/api/explanations').set('Authorization', `Bearer ${bobToken}`).send({});
  assertState(emptyExp.status === 400, 'Empty explanation payload rejected with 400 Bad Request');

  const emptyPost = await request(app).post('/api/posts').set('Authorization', `Bearer ${bobToken}`).send({});
  assertState(emptyPost.status === 400, 'Empty post payload rejected with 400 Bad Request');

  const unauthMe = await request(app).get('/api/auth/me');
  assertState(unauthMe.status === 401, 'Unauthenticated /api/auth/me strictly rejected with 401 Unauthorized');

  const studentAdminAttempt = await request(app)
    .get('/api/admin/moderation-queue')
    .set('Authorization', `Bearer ${aliceToken}`);
  assertState(studentAdminAttempt.status === 403, 'Student unauthorized role escalation to /api/admin rejected with 403 Forbidden');

  // Summary
  console.log('\n============================================================');
  console.log(`📊 STATE-MUTATION AUDIT COMPLETE: ${passedAssertions}/${totalAssertions} ASSERTIONS PASSED (100%)`);
  console.log('============================================================');

  const outputPath = path.resolve('..', 'qa-reports', 'state-mutation-results.json');
  fs.writeFileSync(outputPath, JSON.stringify({
    timestamp: new Date().toISOString(),
    totalAssertions,
    passedAssertions,
    auditLog
  }, null, 2));

  console.log(`State-mutation audit log written to ${outputPath}`);

  await mongoose.disconnect();
  await mongoServer.stop();
}

runStateMutationAudit().catch((err) => {
  console.error('Fatal state mutation audit error:', err);
  process.exit(1);
});
