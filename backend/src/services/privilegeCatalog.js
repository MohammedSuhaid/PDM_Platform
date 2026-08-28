/**
 * privilegeCatalog.js
 *
 * F36: Official platform privilege catalog (Member 4).
 */

export const PRIVILEGE_CATALOG = Object.freeze([
  {
    id: 'highlight_explanation_7d',
    name: 'Highlight Explanation (7 Days)',
    description: 'Pin one of your explanations to the top of browse & search results for a week.',
    cost: 100,
    durationDays: 7,
  },
  {
    id: 'verified_tutor_badge',
    name: 'Verified Tutor Badge',
    description: 'Permanent verification badge shown on your profile, discovery cards, and session listings.',
    cost: 500,
    durationDays: null, // permanent unlock
  },
  {
    id: 'priority_tutoring_queue',
    name: 'Priority Tutoring Queue (14 Days)',
    description: 'Bumps your profile toward the top of discovery feeds for skills you teach.',
    cost: 150,
    durationDays: 14,
  },
  {
    id: 'custom_avatar_frame',
    name: 'Custom Golden Avatar Frame',
    description: 'Cosmetic frame for your profile avatar.',
    cost: 50,
    durationDays: null,
  },
]);

export function getPrivilege(id) {
  return PRIVILEGE_CATALOG.find((p) => p.id === id) || null;
}

export function listPrivileges() {
  return PRIVILEGE_CATALOG;
}
