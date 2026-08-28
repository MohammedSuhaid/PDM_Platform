/**
 * discoveryService.js
 *
 * F14 — Discovery feed generation (Member 3 / Raisa).
 */

import User from '../models/User.js';
import { rankCandidates } from './matchingService.js';

const DEFAULT_PAGE_SIZE = 20;
const CANDIDATE_POOL_LIMIT = 200;

export async function getDiscoveryFeed(seekerId, options = {}) {
  const { page = 1, pageSize = DEFAULT_PAGE_SIZE, weights } = options;

  const seeker = await User.findById(seekerId).lean();
  if (!seeker) {
    const err = new Error('Seeker not found');
    err.statusCode = 404;
    throw err;
  }

  const learnSkills = seeker.learnSkills || seeker.skillsLearn || [];
  const wantedSkills = learnSkills.map((s) => typeof s === 'string' ? s : s.skill).filter(Boolean);

  // If seeker has no learning skills listed, query all other users as candidates
  const query = { _id: { $ne: seeker._id } };
  if (wantedSkills.length > 0) {
    query.$or = [
      { 'teachSkills.skill': { $in: wantedSkills.map(s => new RegExp(`^${s}$`, 'i')) } },
      { 'skillsTeach': { $in: wantedSkills.map(s => new RegExp(`^${s}$`, 'i')) } },
      { 'role': 'tutor' }
    ];
  }

  const candidates = await User.find(query)
    .limit(CANDIDATE_POOL_LIMIT)
    .lean();

  const ranked = rankCandidates(seeker, candidates, weights);

  const start = (page - 1) * pageSize;
  const pageResults = ranked.slice(start, start + pageSize).map((r) => ({
    userId: r.candidate._id,
    name: r.candidate.name,
    avatarUrl: r.candidate.avatar || r.candidate.avatarUrl,
    matchedSkill: r.matchedSkill,
    score: r.score,
    breakdown: r.breakdown,
    isAcceptingSessions: r.candidate.isAcceptingSessions !== false
  }));

  return {
    results: pageResults,
    page,
    pageSize,
    total: ranked.length,
  };
}
