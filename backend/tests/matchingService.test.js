import {
  findBestSkillMatch,
  computeAvailabilityOverlap,
  computeProximityScore,
  computeMatchScore,
  rankCandidates,
} from '../src/services/matchingService.js';

describe('findBestSkillMatch', () => {
  test('returns null when there is no overlap', () => {
    const seeker = { learnSkills: [{ skill: 'Python', reputationScore: 10 }] };
    const candidate = { teachSkills: [{ skill: 'Guitar', reputationScore: 80 }] };
    expect(findBestSkillMatch(seeker, candidate)).toBeNull();
  });

  test('matches skills case-insensitively', () => {
    const seeker = { learnSkills: [{ skill: 'python', reputationScore: 10 }] };
    const candidate = { teachSkills: [{ skill: 'Python', reputationScore: 80 }] };
    const result = findBestSkillMatch(seeker, candidate);
    expect(result.skill).toBe('Python');
    expect(result.candidateRep).toBe(80);
  });

  test('picks the candidate teach-skill with highest reputation when multiple overlap', () => {
    const seeker = {
      learnSkills: [
        { skill: 'Python', reputationScore: 10 },
        { skill: 'SQL', reputationScore: 5 },
      ],
    };
    const candidate = {
      teachSkills: [
        { skill: 'Python', reputationScore: 40 },
        { skill: 'SQL', reputationScore: 90 },
      ],
    };
    const result = findBestSkillMatch(seeker, candidate);
    expect(result.skill).toBe('SQL');
    expect(result.candidateRep).toBe(90);
  });
});

describe('computeAvailabilityOverlap', () => {
  test('returns 0 when there is no overlap', () => {
    const seeker = [{ day: 1, start: 540, end: 600 }]; // Mon 9:00-10:00
    const candidate = [{ day: 2, start: 540, end: 600 }]; // Tue
    expect(computeAvailabilityOverlap(seeker, candidate)).toBe(0);
  });

  test('returns 1 when candidate fully covers seeker slot', () => {
    const seeker = [{ day: 1, start: 540, end: 600 }];
    const candidate = [{ day: 1, start: 480, end: 720 }];
    expect(computeAvailabilityOverlap(seeker, candidate)).toBe(1);
  });

  test('returns partial overlap fraction', () => {
    const seeker = [{ day: 1, start: 540, end: 600 }]; // 60 min window
    const candidate = [{ day: 1, start: 570, end: 630 }]; // overlaps 570-600 = 30 min
    expect(computeAvailabilityOverlap(seeker, candidate)).toBeCloseTo(0.5);
  });

  test('returns 0 when seeker has no availability', () => {
    expect(computeAvailabilityOverlap([], [{ day: 1, start: 0, end: 100 }])).toBe(0);
  });
});

describe('computeProximityScore', () => {
  test('returns null when location data missing', () => {
    expect(computeProximityScore(null, { lat: 1, lng: 1 })).toBeNull();
    expect(computeProximityScore({ lat: 1, lng: 1 }, undefined)).toBeNull();
  });

  test('returns ~1 for identical coordinates', () => {
    const loc = { lat: 23.8103, lng: 90.4125 };
    expect(computeProximityScore(loc, loc)).toBeCloseTo(1);
  });

  test('returns 0 for points far beyond MAX_PROXIMITY_KM', () => {
    const dhaka = { lat: 23.8103, lng: 90.4125 };
    const newYork = { lat: 40.7128, lng: -74.006 };
    expect(computeProximityScore(dhaka, newYork)).toBe(0);
  });
});

describe('computeMatchScore', () => {
  const seeker = {
    _id: 'seeker1',
    learnSkills: [{ skill: 'Python', reputationScore: 20 }],
    availability: [{ day: 1, start: 540, end: 600 }],
    location: { lat: 23.81, lng: 90.41 },
  };

  test('returns null for no skill overlap', () => {
    const candidate = {
      _id: 'cand1',
      teachSkills: [{ skill: 'Guitar', reputationScore: 90 }],
      availability: [],
    };
    expect(computeMatchScore(seeker, candidate)).toBeNull();
  });

  test('returns null when comparing a user to themselves', () => {
    expect(computeMatchScore(seeker, seeker)).toBeNull();
  });

  test('produces a score between 0 and 1 with full data', () => {
    const candidate = {
      _id: 'cand1',
      teachSkills: [{ skill: 'Python', reputationScore: 90 }],
      availability: [{ day: 1, start: 480, end: 720 }],
      location: { lat: 23.82, lng: 90.42 },
    };
    const result = computeMatchScore(seeker, candidate);
    expect(result).not.toBeNull();
    expect(result.matchedSkill).toBe('Python');
    expect(result.score).toBeGreaterThan(0);
    expect(result.score).toBeLessThanOrEqual(1);
  });

  test('renormalizes weights when candidate has no location', () => {
    const candidate = {
      _id: 'cand2',
      teachSkills: [{ skill: 'Python', reputationScore: 90 }],
      availability: [{ day: 1, start: 480, end: 720 }],
      // no location
    };
    const result = computeMatchScore(seeker, candidate);
    expect(result.breakdown.proximity).toBeNull();
    expect(result.score).toBeGreaterThan(0);
  });

  test('respects custom weights', () => {
    const candidate = {
      _id: 'cand3',
      teachSkills: [{ skill: 'Python', reputationScore: 100 }],
      availability: [],
    };
    const allWeightOnTeachRep = { w1: 1, w2: 0, w3: 0, w4: 0 };
    const result = computeMatchScore(seeker, candidate, allWeightOnTeachRep);
    expect(result.score).toBeCloseTo(1);
  });
});

describe('rankCandidates', () => {
  test('sorts candidates by descending score and excludes non-matches', () => {
    const seeker = {
      _id: 'seeker1',
      learnSkills: [{ skill: 'Python', reputationScore: 20 }],
      availability: [],
    };
    const candidates = [
      { _id: 'low', teachSkills: [{ skill: 'Python', reputationScore: 20 }], availability: [] },
      { _id: 'high', teachSkills: [{ skill: 'Python', reputationScore: 95 }], availability: [] },
      { _id: 'nomatch', teachSkills: [{ skill: 'Guitar', reputationScore: 95 }], availability: [] },
    ];
    const ranked = rankCandidates(seeker, candidates);
    expect(ranked).toHaveLength(2);
    expect(ranked[0].candidate._id).toBe('high');
    expect(ranked[1].candidate._id).toBe('low');
  });
});
