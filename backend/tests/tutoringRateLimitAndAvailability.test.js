import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import User from '../src/models/User.js';
import TutoringSession from '../src/models/TutoringSession.js';
import * as tutoringService from '../src/services/tutoringService.js';

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('1-on-1 Tutoring Session Rate-Limiting & Availability Toggle', () => {
  let tutorA, tutorB, student1, student2;

  beforeEach(async () => {
    await User.deleteMany({});
    await TutoringSession.deleteMany({});

    tutorA = await User.create({
      name: 'Diego Tutor',
      email: 'diego@test.com',
      password: 'password123',
      role: 'tutor',
      isAcceptingSessions: true,
      skillsTeach: ['Distributed Systems']
    });

    tutorB = await User.create({
      name: 'Elena Tutor',
      email: 'elena@test.com',
      password: 'password123',
      role: 'tutor',
      isAcceptingSessions: true,
      skillsTeach: ['Algorithms']
    });

    student1 = await User.create({
      name: 'Aisha Student',
      email: 'aisha@test.com',
      password: 'password123',
      role: 'student',
      skillsLearn: ['Distributed Systems']
    });

    student2 = await User.create({
      name: 'Brian Student',
      email: 'brian@test.com',
      password: 'password123',
      role: 'student',
      skillsLearn: ['Distributed Systems']
    });
  });

  it('allows a student to submit a valid 1-on-1 session request', async () => {
    const session = await tutoringService.requestSession(student1._id, {
      tutorId: tutorA._id,
      skill: 'Distributed Systems',
      scheduledTime: new Date(Date.now() + 86400000)
    });

    expect(session).toBeDefined();
    expect(session.status).toBe('pending');
    expect(session.tutor.toString()).toBe(tutorA._id.toString());
    expect(session.learner.toString()).toBe(student1._id.toString());
  });

  it('blocks student spam: rejects second session request to the same tutor within 24 hours', async () => {
    // First request succeeds
    await tutoringService.requestSession(student1._id, {
      tutorId: tutorA._id,
      skill: 'Distributed Systems',
      scheduledTime: new Date(Date.now() + 86400000)
    });

    // Immediate second request to same tutor must be rejected
    await expect(
      tutoringService.requestSession(student1._id, {
        tutorId: tutorA._id,
        skill: 'Distributed Systems',
        scheduledTime: new Date(Date.now() + 172800000)
      })
    ).rejects.toThrow(/already submitted a session request to this tutor today/i);
  });

  it('permits student to request a different tutor on the same day', async () => {
    // Request to tutorA
    await tutoringService.requestSession(student1._id, {
      tutorId: tutorA._id,
      skill: 'Distributed Systems',
      scheduledTime: new Date(Date.now() + 86400000)
    });

    // Request to tutorB should succeed
    const sessionB = await tutoringService.requestSession(student1._id, {
      tutorId: tutorB._id,
      skill: 'Algorithms',
      scheduledTime: new Date(Date.now() + 86400000)
    });

    expect(sessionB).toBeDefined();
    expect(sessionB.tutor.toString()).toBe(tutorB._id.toString());
  });

  it('permits another student to request the same tutor on the same day', async () => {
    // Student 1 requests tutorA
    await tutoringService.requestSession(student1._id, {
      tutorId: tutorA._id,
      skill: 'Distributed Systems',
      scheduledTime: new Date(Date.now() + 86400000)
    });

    // Student 2 requests tutorA -> should succeed
    const sessionStudent2 = await tutoringService.requestSession(student2._id, {
      tutorId: tutorA._id,
      skill: 'Distributed Systems',
      scheduledTime: new Date(Date.now() + 86400000)
    });

    expect(sessionStudent2).toBeDefined();
    expect(sessionStudent2.learner.toString()).toBe(student2._id.toString());
  });

  it('rejects self-booking: student cannot request a session with themselves', async () => {
    await expect(
      tutoringService.requestSession(student1._id, {
        tutorId: student1._id,
        skill: 'Distributed Systems'
      })
    ).rejects.toThrow(/cannot request a tutoring session with yourself/i);
  });

  it('toggles tutor availability and prevents requests when paused', async () => {
    // Tutor pauses 1-on-1 sessions
    const updated = await tutoringService.setTutorSessionAvailability(tutorA._id, false);
    expect(updated.isAcceptingSessions).toBe(false);

    // Verify persisted in DB
    const refreshedTutor = await User.findById(tutorA._id);
    expect(refreshedTutor.isAcceptingSessions).toBe(false);

    // Student attempt should be rejected
    await expect(
      tutoringService.requestSession(student1._id, {
        tutorId: tutorA._id,
        skill: 'Distributed Systems'
      })
    ).rejects.toThrow(/not taking 1-on-1 session requests/i);

    // Tutor re-enables 1-on-1 sessions
    await tutoringService.setTutorSessionAvailability(tutorA._id, true);

    // Student attempt should now succeed
    const session = await tutoringService.requestSession(student1._id, {
      tutorId: tutorA._id,
      skill: 'Distributed Systems'
    });
    expect(session).toBeDefined();
  });
});
