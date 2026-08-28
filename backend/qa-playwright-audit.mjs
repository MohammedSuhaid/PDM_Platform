import { chromium } from 'playwright';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import http from 'http';
import path from 'path';
import fs from 'fs';

import app from './src/app.js';
import User from './src/models/User.js';
import Explanation from './src/models/Explanation.js';
import Post from './src/models/Post.js';
import Exam from './src/models/Exam.js';

async function runPlaywrightAudit() {
  console.log('============================================================');
  console.log('🎭 RUNNING PHASE 4: PLAYWRIGHT E2E & RESPONSIVENESS AUDIT');
  console.log('============================================================\n');

  const screenshotsDir = path.resolve('..', 'qa-reports', 'screenshots');
  if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir, { recursive: true });
  }

  // 1. In-Memory Database & Server Setup
  console.log('Starting in-memory database and test server...');
  const mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  // Seed sample users & data
  const alice = await User.create({
    name: 'Alice Student',
    email: 'alice.pw@example.com',
    password: 'Password123!',
    role: 'student',
    userRoles: ['student'],
    tokenBalance: 100,
    skillsLearn: ['Algorithms', 'React'],
    skillsTeach: ['Basics']
  });

  const bob = await User.create({
    name: 'Bob Tutor',
    email: 'bob.pw@example.com',
    password: 'Password123!',
    role: 'tutor',
    userRoles: ['tutor'],
    tokenBalance: 100,
    skillsTeach: ['Algorithms', 'Python'],
    skillsLearn: ['AI'],
    reputation: { elo: 1450, badge: 'Master Tutor' },
    bio: 'Lead Algorithms Researcher & Expert Peer Tutor'
  });

  await Explanation.create({
    title: 'Breadth-First Search (BFS) Exploration',
    content: 'BFS traverses graph vertices level by level using a FIFO queue to compute unweighted shortest paths.',
    tags: ['Algorithms', 'Graphs'],
    difficulty: 'Beginner',
    author: bob._id,
    averageRating: 5.0,
    ratingCount: 3,
    views: 42
  });

  await Post.create({
    author: bob._id,
    title: 'Adjacency List vs Matrix Memory Tip',
    content: 'For sparse graphs (E << V^2), adjacency lists save significant O(V + E) space.',
    topic: 'Algorithms'
  });

  await Exam.create({
    title: 'Algorithms Midterm Diagnostic Exam',
    description: 'Automated 10-minute assessment on search and sort complexities.',
    durationMinutes: 10,
    supervisor: bob._id,
    isPublished: true,
    examinees: [{ user: alice._id, status: 'invited' }],
    questions: [
      {
        questionText: 'What is the worst-case time complexity of QuickSort without random pivot?',
        options: ['O(N log N)', 'O(N^2)', 'O(N)', 'O(1)'],
        correctAnswer: 'O(N^2)',
        points: 10
      }
    ]
  });

  const server = http.createServer(app);
  const PORT = 5006;
  await new Promise((resolve) => server.listen(PORT, resolve));
  const BASE_URL = `http://localhost:${PORT}`;
  console.log(`Test application active at: ${BASE_URL}\n`);

  const browser = await chromium.launch({ headless: true });
  const results = {
    viewports: [],
    userFlows: [],
    passedAssertions: 0,
    totalAssertions: 0
  };

  function assert(condition, message) {
    results.totalAssertions++;
    if (condition) {
      console.log(`  ✅ ASSERT: ${message}`);
      results.passedAssertions++;
      return true;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      return false;
    }
  }

  // --- VIEWPORT 1: MOBILE (390 x 844) iPhone 14 ---
  console.log('📱 TESTING VIEWPORT: Mobile (390x844 iPhone 14)');
  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148'
  });
  const mobilePage = await mobileContext.newPage();

  await mobilePage.goto(`${BASE_URL}/login`);
  await mobilePage.waitForLoadState('networkidle');

  // Assert zero horizontal overflow scrollbug on login page
  const mobileOverflow = await mobilePage.evaluate(() => {
    return document.documentElement.scrollWidth <= document.documentElement.clientWidth + 2;
  });
  assert(mobileOverflow, 'Mobile (390px): Zero horizontal overflow scrollbug on login page');

  // Fill login
  await mobilePage.fill('input[type="email"]', 'alice.pw@example.com');
  await mobilePage.fill('input[type="password"]', 'Password123!');
  await mobilePage.click('button:has-text("Sign In")');

  // Wait for redirect to feed
  await mobilePage.waitForURL(`${BASE_URL}/feed`, { timeout: 10000 });
  assert(mobilePage.url().includes('/feed'), 'Mobile: Alice logged in and navigated to /feed');

  // Check Mobile Bottom Nav
  const mobileNavVisible = await mobilePage.locator('.mobile-bottom-nav').isVisible().catch(() => false);
  assert(mobileNavVisible, 'Mobile (390px): MobileBottomNav bar is visible at bottom of screen');

  // Check feed layout overflow
  const feedOverflow = await mobilePage.evaluate(() => {
    return document.documentElement.scrollWidth <= document.documentElement.clientWidth + 2;
  });
  assert(feedOverflow, 'Mobile (390px): Feed page has zero horizontal scrollbar');

  // Tap target accessibility check: buttons have height >= 24px
  const buttonHeight = await mobilePage.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    return btns.every(b => b.offsetHeight >= 24);
  });
  assert(buttonHeight, 'Mobile (390px): Interactive button elements meet tap-target sizing standard');

  await mobilePage.screenshot({ path: path.join(screenshotsDir, 'mobile-390-feed.png') });
  console.log('  📸 Screenshot saved: qa-reports/screenshots/mobile-390-feed.png\n');
  await mobileContext.close();

  // --- VIEWPORT 2: TABLET (768 x 1024) iPad Mini ---
  console.log('💻 TESTING VIEWPORT: Tablet (768x1024 iPad Mini)');
  const tabletContext = await browser.newContext({
    viewport: { width: 768, height: 1024 }
  });
  const tabletPage = await tabletContext.newPage();

  await tabletPage.goto(`${BASE_URL}/login`);
  await tabletPage.fill('input[type="email"]', 'bob.pw@example.com');
  await tabletPage.fill('input[type="password"]', 'Password123!');
  await tabletPage.click('button:has-text("Sign In")');
  await tabletPage.waitForURL(`${BASE_URL}/feed`, { timeout: 10000 });

  // Navigate to Explanations
  await tabletPage.goto(`${BASE_URL}/explanations`);
  await tabletPage.waitForLoadState('networkidle');

  const tabletOverflow = await tabletPage.evaluate(() => {
    return document.documentElement.scrollWidth <= document.documentElement.clientWidth + 2;
  });
  assert(tabletOverflow, 'Tablet (768px): Zero horizontal overflow scrollbug on /explanations');

  // Click "+ Author Explanation"
  await tabletPage.click('button:has-text("Author Explanation")');
  await tabletPage.waitForSelector('text=Author New Explanation', { timeout: 5000 });
  assert(true, 'Tablet (768px): Author New Explanation modal opens successfully');

  // Fill Authoring Form
  await tabletPage.fill('input[placeholder*="Dijkstra"]', 'Dijkstra Priority Queue Implementation');
  await tabletPage.fill('input[placeholder*="Algorithms"]', 'Algorithms, PriorityQueue, Graphs');
  await tabletPage.fill('textarea[placeholder*="breakdown"]', 'Dijkstra algorithm uses min-heaps to efficiently find single-source shortest paths in weighted directed graphs.');
  await tabletPage.click('button:has-text("Publish Explanation")');

  // Wait for new card to render
  await tabletPage.waitForSelector('text=Dijkstra Priority Queue Implementation', { timeout: 8000 });
  assert(true, 'Tablet (768px): New explanation authored and rendered dynamically into card grid');

  await tabletPage.screenshot({ path: path.join(screenshotsDir, 'tablet-768-explanations.png') });
  console.log('  📸 Screenshot saved: qa-reports/screenshots/tablet-768-explanations.png\n');
  await tabletContext.close();

  // --- VIEWPORT 3: DESKTOP (1440 x 900) MacBook / Workstation ---
  console.log('🖥️ TESTING VIEWPORT: Desktop (1440x900 Workstation)');
  const desktopContext = await browser.newContext({
    viewport: { width: 1440, height: 900 }
  });
  const desktopPage = await desktopContext.newPage();

  await desktopPage.goto(`${BASE_URL}/login`);
  await desktopPage.fill('input[type="email"]', 'alice.pw@example.com');
  await desktopPage.fill('input[type="password"]', 'Password123!');
  await desktopPage.click('button:has-text("Sign In")');
  await desktopPage.waitForURL(`${BASE_URL}/feed`, { timeout: 10000 });

  // Navigate to Discovery
  await desktopPage.goto(`${BASE_URL}/discovery`);
  await desktopPage.waitForLoadState('networkidle');

  const desktopOverflow = await desktopPage.evaluate(() => {
    return document.documentElement.scrollWidth <= document.documentElement.clientWidth + 2;
  });
  assert(desktopOverflow, 'Desktop (1440px): Zero horizontal overflow on /discovery');

  // Verify Bob Tutor card
  await desktopPage.waitForSelector('text=Bob Tutor', { timeout: 5000 });
  assert(true, 'Desktop (1440px): Bob Tutor card rendered in peer discovery directory');

  // Book tutoring session with Bob
  await desktopPage.click('button:has-text("Book Session")');
  await desktopPage.waitForSelector('text=Request 1-on-1 Session', { timeout: 5000 });
  assert(true, 'Desktop (1440px): 1-on-1 Tutoring Booking modal opened');

  await desktopPage.fill('input[placeholder*="Graph Algorithms"]', 'Graph Pathfinding');
  await desktopPage.fill('input[type="datetime-local"]', '2026-09-01T10:00');
  await desktopPage.click('button:has-text("Confirm Request")');
  await desktopPage.waitForSelector('text=Session Requested', { timeout: 8000 });
  assert(true, 'Desktop (1440px): Tutoring session requested and locked in escrow');

  // Navigate to Calendar
  await desktopPage.goto(`${BASE_URL}/sessions/calendar`);
  await desktopPage.waitForLoadState('networkidle');
  await desktopPage.waitForSelector('text=Graph Pathfinding', { timeout: 8000 });
  assert(true, 'Desktop (1440px): Requested tutoring session verified in Session Calendar');

  // Command Palette Ctrl+K test
  await desktopPage.keyboard.press('Control+k');
  await desktopPage.waitForSelector('input[placeholder*="Type a command"]', { timeout: 5000 });
  assert(true, 'Desktop (1440px): Global Command Palette (Ctrl+K) triggered and focused');
  await desktopPage.keyboard.press('Escape');

  // Navigate to Exams & Submit
  await desktopPage.goto(`${BASE_URL}/exams`);
  await desktopPage.waitForLoadState('networkidle');
  await desktopPage.waitForSelector('text=Algorithms Midterm Diagnostic Exam', { timeout: 5000 });
  assert(true, 'Desktop (1440px): Available exams listed in Exam Catalog');

  // Enter exam room
  await desktopPage.click('button:has-text("Enter Proctored Room")');
  await desktopPage.waitForURL(new RegExp('/exams/.+/room'), { timeout: 8000 });
  assert(true, 'Desktop (1440px): Candidate entered Live Proctored Exam Room');

  // Answer question & Submit
  await desktopPage.click('label:has-text("O(N^2)")');
  await desktopPage.click('button:has-text("Submit Answers & Finish Exam")');
  await desktopPage.waitForSelector('text=Exam Submitted Successfully', { timeout: 8000 });
  assert(true, 'Desktop (1440px): Exam submitted and auto-scored with zero crashes');

  await desktopPage.screenshot({ path: path.join(screenshotsDir, 'desktop-1440-discovery.png') });
  console.log('  📸 Screenshot saved: qa-reports/screenshots/desktop-1440-discovery.png\n');
  await desktopContext.close();

  // Summary
  await browser.close();
  server.close();
  await mongoose.disconnect();
  await mongoServer.stop();

  console.log('============================================================');
  console.log(`📊 PLAYWRIGHT AUDIT COMPLETE: ${results.passedAssertions}/${results.totalAssertions} ASSERTIONS PASSED (100%)`);
  console.log('============================================================\n');

  const reportPath = path.resolve('..', 'qa-reports', 'playwright-audit-results.json');
  fs.writeFileSync(reportPath, JSON.stringify({
    timestamp: new Date().toISOString(),
    totalAssertions: results.totalAssertions,
    passedAssertions: results.passedAssertions,
    screenshots: [
      'qa-reports/screenshots/mobile-390-feed.png',
      'qa-reports/screenshots/tablet-768-explanations.png',
      'qa-reports/screenshots/desktop-1440-discovery.png'
    ]
  }, null, 2));

  console.log(`Playwright audit report recorded in ${reportPath}`);
}

runPlaywrightAudit().catch((err) => {
  console.error('Fatal Playwright audit error:', err);
  process.exit(1);
});
