import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import path from 'path';
import fs from 'fs';
import User from '../models/User.js';
import Explanation from '../models/Explanation.js';
import Post from '../models/Post.js';
import Connection from '../models/Connection.js';
import Taxonomy from '../models/Taxonomy.js';
import { probeEmbeddability } from '../services/mediaIngestService.js';

export const seed = async (mongoUri) => {
  const uri = mongoUri || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/et_platform';
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(uri);
  }

  // Clear existing collections
  await Promise.all([
    User.deleteMany({}),
    Explanation.deleteMany({}),
    Post.deleteMany({}),
    Connection.deleteMany({}),
    Taxonomy.deleteMany({})
  ]);

  // Ensure local uploads seed directory
  const seedMediaDir = path.resolve('uploads', 'seed');
  fs.mkdirSync(seedMediaDir, { recursive: true });

  // Seed Taxonomies
  const topics = [
    'JavaScript', 'Python', 'React', 'Node.js', 'Data Structures',
    'Algorithms', 'Machine Learning', 'System Design', 'DevOps',
    'SQL', 'Calculus', 'Mobile Dev', 'Cybersecurity', 'UI/UX Design'
  ];
  await Taxonomy.insertMany(topics.map(name => ({ name, category: 'Tech' })));

  // Seed Users (including Persona Aisha & Persona Diego)
  const hashedPassword = await bcrypt.hash('password123', 10);
  const users = await User.insertMany([
    {
      name: 'Admin Moderator',
      email: 'admin@example.com',
      password: hashedPassword,
      role: 'admin',
      roles: ['admin', 'tutor'],
      bio: 'Platform Lead & Computer Science Faculty',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      skillsTeach: ['System Design', 'Algorithms', 'Cybersecurity'],
      skillsLearn: ['Machine Learning'],
      tokenBalance: 500,
      reputation: { elo: 1650, ratingCount: 48, badges: ['Master Explainer', 'Admin Verified'] }
    },
    {
      name: 'Sarah Chen (Senior Tutor)',
      email: 'sarah@example.com',
      password: hashedPassword,
      role: 'tutor',
      roles: ['tutor', 'student'],
      bio: 'Full-stack Engineer & Algorithms Mentor',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
      skillsTeach: ['React', 'JavaScript', 'Node.js'],
      skillsLearn: ['Python', 'Machine Learning'],
      tokenBalance: 250,
      reputation: { elo: 1520, ratingCount: 32, badges: ['Master Explainer'] }
    },
    {
      name: 'Diego (Senior Tutor Persona)',
      email: 'diego@example.com',
      password: hashedPassword,
      role: 'tutor',
      roles: ['tutor', 'learner'],
      bio: 'Senior Backend Architect & Real-Time Systems Specialist',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
      skillsTeach: ['Node.js', 'System Design', 'SQL'],
      skillsLearn: ['Machine Learning', 'DevOps'],
      tokenBalance: 300,
      reputation: { elo: 1580, ratingCount: 38, badges: ['Master Explainer', 'Top Rated'] }
    },
    {
      name: 'Aisha (Student Persona)',
      email: 'aisha@example.com',
      password: hashedPassword,
      role: 'student',
      roles: ['student', 'learner'],
      bio: 'Enthusiastic CS student preparing for full-stack and systems engineering',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      skillsTeach: ['Data Structures'],
      skillsLearn: ['React', 'Node.js', 'System Design'],
      tokenBalance: 150,
      reputation: { elo: 1280, ratingCount: 12, badges: ['Curious Mind'] }
    }
  ]);

  const [adminUser, sarah, diego, aisha] = users;

  // Seed Connections
  await Connection.create({
    requester: diego._id,
    recipient: aisha._id,
    relationshipRole: 'Tutor-Learner',
    status: 'accepted'
  });

  await Connection.create({
    requester: sarah._id,
    recipient: aisha._id,
    relationshipRole: 'Student-Tutor',
    status: 'pending'
  });

  // Seed Explanations
  await Explanation.create([
    {
      title: 'Mastering React 19 Server Components & Actions',
      content: 'Deep dive into React Server Components (RSC), asynchronous data flow, action handlers, and modern web application architecture.',
      type: 'text',
      author: sarah._id,
      tags: ['React', 'JavaScript', 'Web Dev'],
      views: 340,
      averageRating: 4.8,
      ratingCount: 14
    },
    {
      title: 'High-Throughput Node.js Microservices Architecture',
      content: 'Designing resilient microservices with event loops, backpressure management, clustering, and Redis pub/sub messaging.',
      type: 'text',
      author: diego._id,
      tags: ['Node.js', 'System Design', 'DevOps'],
      views: 520,
      averageRating: 4.9,
      ratingCount: 22
    }
  ]);

  // Seed Verified Reels from Public & Self-Hosted Testbed (Zero Dead GCS URLs)
  const verifiedReelConfigs = [
    {
      title: 'Big Buck Bunny Animation Breakdown',
      topic: 'Algorithms',
      url: 'https://www.w3schools.com/html/mov_bbb.mp4',
      author: adminUser._id
    },
    {
      title: 'HTML5 Video Stream Pipeline',
      topic: 'JavaScript',
      url: 'https://www.w3schools.com/html/movie.mp4',
      author: sarah._id
    },
    {
      title: 'High-Performance 10-Second Quick Clip',
      topic: 'System Design',
      url: 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/360/Big_Buck_Bunny_360_10s_1MB.mp4',
      author: diego._id
    },
    {
      title: 'Machine Learning Basics - Neural Networks Explained',
      topic: 'Machine Learning',
      url: 'https://www.youtube.com/watch?v=Oe421EPjeBE',
      author: diego._id
    },
    {
      title: 'Complete Python in 100 Seconds',
      topic: 'Python',
      url: 'https://www.youtube.com/watch?v=x7X9w_GIm1s',
      author: sarah._id
    },
    {
      title: 'Vimeo Animation Portfolio Sample',
      topic: 'UI/UX Design',
      url: 'https://vimeo.com/76979871',
      author: adminUser._id
    }
  ];

  for (const r of verifiedReelConfigs) {
    const probe = await probeEmbeddability(r.url);
    await Post.create({
      author: r.author,
      content: `🎬 ${r.title} — Essential concepts explained simply!`,
      topic: r.topic,
      postType: 'reel',
      videoUrl: r.url,
      media: [{
        source: probe.source || 'mp4',
        url: r.url,
        providerId: probe.providerId || '',
        embeddable: probe.embeddable !== undefined ? probe.embeddable : true,
        poster: probe.poster || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=600',
        fallbackUrl: probe.fallbackUrl || r.url,
        durationSec: 60,
        status: probe.status || 'live',
        probedAt: new Date()
      }],
      likes: [aisha._id, sarah._id]
    });
  }

  // Seed Regular Social Feed Posts
  await Post.create([
    {
      author: sarah._id,
      content: '🚀 Just published a complete breakdown of React 19 state transitions! Feel free to ask questions in the comments below.',
      topic: 'React',
      postType: 'post',
      likes: [diego._id, aisha._id]
    },
    {
      author: diego._id,
      content: '💡 Systems Architecture Tip: Always design your event-driven microservices to be idempotent under network retries!',
      topic: 'System Design',
      postType: 'post',
      likes: [sarah._id, aisha._id]
    }
  ]);

  console.log(`✅ Seeded ${users.length} users, ${verifiedReelConfigs.length} verified educational reels, posts & connections successfully!`);
};

if (process.argv[1]?.includes('seedData.js')) {
  seed().then(() => process.exit(0)).catch(err => {
    console.error(err);
    process.exit(1);
  });
}
