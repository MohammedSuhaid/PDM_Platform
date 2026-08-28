/**
 * matchingService.js
 *
 * F15 — Matching algorithm (Raisa / Sprint 3).
 *
 *   score = w1 * reputation(teach) + w2 * reputation(learn)
 *         + w3 * availabilityOverlap + w4 * proximity
 */

export const DEFAULT_WEIGHTS = Object.freeze({
  w1: 0.4, // candidate's teach-reputation in the matched skill
  w2: 0.15, // seeker's own learn-reputation in that skill
  w3: 0.3, // availability overlap
  w4: 0.15, // proximity (dropped/renormalized if no location data)
});

export const MAX_REPUTATION = 100;
export const MAX_PROXIMITY_KM = 50;
export const MINUTES_PER_WEEK = 7 * 24 * 60;

/**
 * Normalizes user skill entries from either String ("Python") or Object ({ skill: "Python", reputationScore: 85 })
 */
function normalizeSkills(skills = [], user = null) {
  if (!Array.isArray(skills)) return [];
  return skills.map(s => {
    if (typeof s === 'string') {
      const eloScore = user?.reputation?.elo ? Math.min(100, Math.round(user.reputation.elo / 20)) : 50;
      return { skill: s, reputationScore: eloScore };
    }
    if (s && typeof s === 'object') {
      const rep = s.reputationScore ?? (user?.reputation?.elo ? Math.min(100, Math.round(user.reputation.elo / 20)) : 50);
      return { skill: s.skill || s.name || '', reputationScore: rep };
    }
    return { skill: '', reputationScore: 0 };
  }).filter(s => Boolean(s.skill));
}

/**
 * Normalizes availability slots from either numeric { day: 1, start: 540, end: 600 }
 * or User model format { day: 'Monday', startTime: '09:00', endTime: '11:00' }.
 */
function normalizeAvailabilitySlots(slots = []) {
  if (!Array.isArray(slots)) return [];
  const DAY_MAP = {
    'monday': 1, 'tuesday': 2, 'wednesday': 3, 'thursday': 4,
    'friday': 5, 'saturday': 6, 'sunday': 7,
    1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7
  };

  return slots.map(slot => {
    let day = slot.day;
    if (typeof day === 'string') {
      day = DAY_MAP[day.toLowerCase()] || 1;
    }
    let start = slot.start;
    let end = slot.end;
    if (start === undefined && slot.startTime) {
      const [h, m] = slot.startTime.split(':').map(Number);
      start = (h || 0) * 60 + (m || 0);
    }
    if (end === undefined && slot.endTime) {
      const [h, m] = slot.endTime.split(':').map(Number);
      end = (h || 0) * 60 + (m || 0);
    }
    return { day: Number(day) || 1, start: Number(start) || 0, end: Number(end) || 0 };
  });
}

/**
 * Find the best skill overlap between what the seeker wants to learn and what
 * the candidate can teach.
 */
export function findBestSkillMatch(seeker, candidate) {
  const learnSkills = normalizeSkills(seeker.learnSkills || seeker.skillsLearn || [], seeker);
  const teachSkills = normalizeSkills(candidate.teachSkills || candidate.skillsTeach || [], candidate);

  let best = null;

  for (const learn of learnSkills) {
    const teachMatch = teachSkills.find(
      (t) => t.skill.toLowerCase() === learn.skill.toLowerCase()
    );
    if (!teachMatch) continue;

    if (!best || (teachMatch.reputationScore || 0) > (best.candidateRep || 0)) {
      best = {
        skill: teachMatch.skill,
        candidateRep: teachMatch.reputationScore ?? (candidate.reputation?.elo ? Math.min(100, Math.round(candidate.reputation.elo / 20)) : 50),
        seekerRep: learn.reputationScore ?? (seeker.reputation?.elo ? Math.min(100, Math.round(seeker.reputation.elo / 20)) : 50),
      };
    }
  }

  return best;
}

/**
 * Converts weekly availability slot lists into overlap minutes, normalized
 * by the seeker's total available minutes for the week.
 */
export function computeAvailabilityOverlap(seekerRaw = [], candidateRaw = []) {
  const seekerSlots = normalizeAvailabilitySlots(seekerRaw);
  const candidateSlots = normalizeAvailabilitySlots(candidateRaw);
  if (!seekerSlots.length || !candidateSlots.length) return 0;

  let seekerTotalMinutes = 0;
  let overlapMinutes = 0;

  for (const s of seekerSlots) {
    seekerTotalMinutes += Math.max(0, (s.end || 0) - (s.start || 0));

    for (const c of candidateSlots) {
      if (c.day !== s.day) continue;
      const overlapStart = Math.max(s.start || 0, c.start || 0);
      const overlapEnd = Math.min(s.end || 0, c.end || 0);
      if (overlapEnd > overlapStart) {
        overlapMinutes += overlapEnd - overlapStart;
      }
    }
  }

  if (seekerTotalMinutes === 0) return 0;
  return Math.min(1, overlapMinutes / seekerTotalMinutes);
}

/**
 * Haversine distance in km between two lat/lng points.
 */
export function haversineKm(a, b) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * Proximity score in [0, 1]
 */
export function computeProximityScore(seekerLoc, candidateLoc) {
  if (
    !seekerLoc ||
    !candidateLoc ||
    typeof seekerLoc.lat !== 'number' ||
    typeof candidateLoc.lat !== 'number'
  ) {
    return null;
  }
  const distKm = haversineKm(seekerLoc, candidateLoc);
  return Math.max(0, 1 - distKm / MAX_PROXIMITY_KM);
}

/**
 * Computes the full match score between a seeker and a single candidate.
 */
export function computeMatchScore(seeker, candidate, weights = DEFAULT_WEIGHTS) {
  if (!seeker || !candidate || String(seeker._id) === String(candidate._id)) {
    return null;
  }

  const skillMatch = findBestSkillMatch(seeker, candidate);
  if (!skillMatch) return null;

  const teachRepNorm = Math.min(1, skillMatch.candidateRep / MAX_REPUTATION);
  const learnRepNorm = Math.min(1, skillMatch.seekerRep / MAX_REPUTATION);
  const availabilityOverlap = computeAvailabilityOverlap(
    seeker.availability || seeker.weeklyAvailability,
    candidate.availability || candidate.weeklyAvailability
  );
  const proximity = computeProximityScore(seeker.location, candidate.location);

  let { w1, w2, w3, w4 } = { ...DEFAULT_WEIGHTS, ...weights };

  let proximityTerm = 0;
  if (proximity === null) {
    const scale = 1 / (w1 + w2 + w3);
    w1 *= scale;
    w2 *= scale;
    w3 *= scale;
  } else {
    proximityTerm = w4 * proximity;
  }

  const score =
    w1 * teachRepNorm + w2 * learnRepNorm + w3 * availabilityOverlap + proximityTerm;

  return {
    score: Number(score.toFixed(4)),
    matchedSkill: skillMatch.skill,
    breakdown: {
      teachRepNorm: Number(teachRepNorm.toFixed(4)),
      learnRepNorm: Number(learnRepNorm.toFixed(4)),
      availabilityOverlap: Number(availabilityOverlap.toFixed(4)),
      proximity: proximity === null ? null : Number(proximity.toFixed(4)),
    },
  };
}

/**
 * Ranks a list of candidates for a seeker, highest score first.
 */
export function rankCandidates(seeker, candidates, weights = DEFAULT_WEIGHTS) {
  if (!Array.isArray(candidates)) return [];
  return candidates
    .map((candidate) => {
      const result = computeMatchScore(seeker, candidate, weights);
      return result ? { candidate, ...result } : null;
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score);
}
