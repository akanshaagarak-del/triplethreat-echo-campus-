import type {
  CampusLocationId,
  Category,
  DuplicateMatch,
  IssueReport,
  Severity,
} from '../types/echo';

interface CategoryRule {
  phrases: string[];
  keywords: string[];
}

const CATEGORY_RULES: Record<Exclude<Category, 'Other'>, CategoryRule> = {
  'Water Supply': {
    phrases: [
      'water cooler',
      'drinking water',
      'no water',
      'water supply',
      'low pressure',
      'water leak',
      'hot water',
    ],
    keywords: [
      'water',
      'cooler',
      'tap',
      'drink',
      'drinking',
      'pressure',
      'tank',
      'geyser',
      'pipe',
      'leak',
      'leaking',
      'dry',
      'dispenser',
      'purifier',
      'ro',
    ],
  },
  Electricity: {
    phrases: [
      'power cut',
      'power outage',
      'power supply',
      'exposed wire',
      'short circuit',
      'no electricity',
      'switch board',
      'street light',
      'ceiling fan',
    ],
    keywords: [
      'electricity',
      'electric',
      'power',
      'light',
      'lights',
      'lighting',
      'bulb',
      'tubelight',
      'fan',
      'switch',
      'socket',
      'plug',
      'voltage',
      'wire',
      'wiring',
      'spark',
      'shock',
      'breaker',
      'mcb',
      'outage',
      'blackout',
    ],
  },
  'Wi-Fi & Internet': {
    phrases: [
      'wi fi',
      'no internet',
      'slow wifi',
      'keeps disconnecting',
      'network drop',
      'access point',
      'lan port',
    ],
    keywords: [
      'wifi',
      'internet',
      'network',
      'router',
      'ethernet',
      'lan',
      'broadband',
      'signal',
      'connection',
      'disconnect',
      'disconnecting',
      'slow',
      'deadzone',
    ],
  },
  Cleanliness: {
    phrases: [
      'overflowing bin',
      'garbage pile',
      'food waste',
      'bad smell',
      'foul smell',
      'not cleaned',
      'spilled food',
    ],
    keywords: [
      'clean',
      'cleanliness',
      'dirty',
      'garbage',
      'trash',
      'waste',
      'dustbin',
      'bin',
      'litter',
      'spill',
      'spilled',
      'mess',
      'smell',
      'odor',
      'odour',
      'hygiene',
      'sweep',
      'mop',
      'stain',
      'pest',
      'cockroach',
    ],
  },
  'Washroom Maintenance': {
    phrases: [
      'washroom clogged',
      'restroom dirty',
      'toilet flush',
      'flush broken',
      'no soap',
      'soap dispenser',
      'drain blocked',
      'clogged sink',
    ],
    keywords: [
      'washroom',
      'restroom',
      'toilet',
      'bathroom',
      'urinal',
      'flush',
      'sink',
      'drain',
      'clogged',
      'blocked',
      'sanitary',
      'soap',
      'mirror',
      'commode',
      'latch',
    ],
  },
  Infrastructure: {
    phrases: [
      'lift stuck',
      'elevator not working',
      'broken stair',
      'ceiling leak',
      'wall crack',
      'door lock',
      'broken glass',
      'hand rail',
    ],
    keywords: [
      'lift',
      'elevator',
      'stair',
      'stairs',
      'staircase',
      'railing',
      'handrail',
      'ceiling',
      'roof',
      'wall',
      'crack',
      'floor',
      'tile',
      'tiles',
      'pothole',
      'door',
      'window',
      'glass',
      'gate',
      'corridor',
      'ramp',
      'lock',
      'hinge',
    ],
  },
  'Classroom Maintenance': {
    phrases: [
      'smart board',
      'white board',
      'not working',
      'broken bench',
      'broken chair',
      'broken desk',
      'ac not cooling',
      'mic not working',
    ],
    keywords: [
      'classroom',
      'bench',
      'benches',
      'desk',
      'desks',
      'chair',
      'chairs',
      'projector',
      'whiteboard',
      'blackboard',
      'board',
      'duster',
      'marker',
      'speaker',
      'mic',
      'microphone',
      'ac',
      'airconditioner',
      'podium',
      'curtain',
      'screen',
    ],
  },
};

const SAFETY_ESCALATION_TERMS = [
  'exposed wire',
  'short circuit',
  'electric shock',
  'spark',
  'sparking',
  'smoke',
  'fire',
  'gas leak',
  'broken glass',
  'lift stuck',
  'collapse',
  'hazard',
  'unsafe',
  'emergency',
  'live wire',
  'flooding',
];

const STOP_WORDS = new Set([
  'a',
  'an',
  'the',
  'is',
  'are',
  'was',
  'were',
  'be',
  'been',
  'being',
  'have',
  'has',
  'had',
  'do',
  'does',
  'did',
  'of',
  'in',
  'on',
  'at',
  'to',
  'for',
  'with',
  'by',
  'from',
  'about',
  'into',
  'near',
  'around',
  'and',
  'or',
  'but',
  'not',
  'no',
  'very',
  'really',
  'still',
  'just',
  'this',
  'that',
  'these',
  'those',
  'it',
  'its',
  'there',
  'here',
  'my',
  'our',
  'all',
  'some',
  'many',
  'since',
  'yesterday',
  'today',
  'morning',
  'evening',
  'afternoon',
  'please',
  'issue',
  'problem',
  'broken',
  'working',
  'stopped',
  'need',
  'needs',
  'fix',
  'fixed',
  'block',
  'hostel',
  'boys',
  'girls',
  'canteen',
  'library',
  'auditorium',
  'activity',
  'center',
  'campus',
]);

/** Basic lightweight stemming so "coolers"/"cooler", "leaking"/"leak" align nicely. */
function stemToken(token: string): string {
  if (token.length <= 3) return token;
  if (token.endsWith('ing') && token.length > 5) return token.slice(0, -3);
  if (token.endsWith('ied') && token.length > 5) return `${token.slice(0, -3)}y`;
  if (token.endsWith('es') && token.length > 4) return token.slice(0, -2);
  if (token.endsWith('ed') && token.length > 4) return token.slice(0, -2);
  if (token.endsWith('s') && !token.endsWith('ss') && token.length > 3) {
    return token.slice(0, -1);
  }
  return token;
}

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/wi-?fi/g, 'wifi')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractMeaningfulTokens(text: string): string[] {
  const norm = normalizeText(text);
  const tokens = norm.split(' ').filter(Boolean);
  const unique = new Set<string>();

  for (const token of tokens) {
    if (token.length < 2) continue;
    if (STOP_WORDS.has(token)) continue;
    unique.add(stemToken(token));
  }

  return Array.from(unique);
}

/**
 * Extracts explicit floor tokens (e.g., "ground", "1", "2", "3", "4") so we
 * do NOT falsely merge "2nd floor water cooler" with "ground floor water cooler".
 */
export function extractFloorHints(text: string): Set<string> {
  const lower = text.toLowerCase();
  const floors = new Set<string>();

  if (/\bground\s*(floor|flr|lvl|level)\b|\bgf\b/.test(lower)) floors.add('0');
  if (/\b(1st|first|1)\s*(floor|flr)\b/.test(lower)) floors.add('1');
  if (/\b(2nd|second|2)\s*(floor|flr)\b/.test(lower)) floors.add('2');
  if (/\b(3rd|third|3)\s*(floor|flr)\b/.test(lower)) floors.add('3');
  if (/\b(4th|fourth|4)\s*(floor|flr)\b/.test(lower)) floors.add('4');
  if (/\b(5th|fifth|5)\s*(floor|flr)\b/.test(lower)) floors.add('5');

  return floors;
}

/** Extracts explicit room numbers (e.g. "204", "301", "105") to avoid false merges across rooms. */
export function extractRoomNumbers(text: string): Set<string> {
  const matches = text.toLowerCase().match(/\b(room|rm|lab|hall)?\s*([a-z]?\d{3})\b/g) ?? [];
  const rooms = new Set<string>();
  for (const m of matches) {
    const num = m.match(/\d{3}/)?.[0];
    if (num) rooms.add(num);
  }
  return rooms;
}

function getBigrams(str: string): Set<string> {
  const clean = str.replace(/\s+/g, '');
  const set = new Set<string>();
  for (let i = 0; i < clean.length - 1; i++) {
    set.add(clean.slice(i, i + 2));
  }
  return set;
}

function diceSimilarity(a: string, b: string): number {
  const ba = getBigrams(a);
  const bb = getBigrams(b);
  if (ba.size === 0 || bb.size === 0) return 0;
  let intersection = 0;
  for (const g of ba) {
    if (bb.has(g)) intersection++;
  }
  return (2 * intersection) / (ba.size + bb.size);
}

export interface ClassificationResult {
  category: Category;
  matchedKeywords: string[];
  matchType: 'phrase' | 'keyword' | 'fallback';
  normalizedText: string;
  safetyEscalated: boolean;
}

export function detectSafetyEscalation(text: string): boolean {
  const norm = normalizeText(text);
  return SAFETY_ESCALATION_TERMS.some((term) => norm.includes(term));
}

export function suggestCategory(description: string): ClassificationResult {
  const norm = normalizeText(description);
  const tokens = new Set(norm.split(' ').filter(Boolean));
  const safetyEscalated = detectSafetyEscalation(description);

  let bestCategory: Category = 'Other';
  let bestScore = 0;
  let bestMatches: string[] = [];
  let bestType: 'phrase' | 'keyword' | 'fallback' = 'fallback';

  for (const [cat, rule] of Object.entries(CATEGORY_RULES) as Array<
    [Exclude<Category, 'Other'>, CategoryRule]
  >) {
    let score = 0;
    const matches: string[] = [];
    let hasPhrase = false;

    for (const phrase of rule.phrases) {
      if (norm.includes(phrase)) {
        score += 3;
        matches.push(phrase);
        hasPhrase = true;
      }
    }

    for (const kw of rule.keywords) {
      if (tokens.has(kw)) {
        score += 1;
        matches.push(kw);
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestCategory = cat;
      bestMatches = Array.from(new Set(matches));
      bestType = hasPhrase ? 'phrase' : 'keyword';
    }
  }

  return {
    category: bestCategory,
    matchedKeywords: bestMatches,
    matchType: bestType,
    normalizedText: norm,
    safetyEscalated,
  };
}

export function computeSeverity(
  confirmations: number,
  safetyEscalated: boolean
): Severity {
  if (safetyEscalated || confirmations >= 4) return 'Critical';
  if (confirmations >= 2) return 'High';
  return 'Medium';
}

/**
 * Intelligent duplicate detection for ECHO.
 *
 * Non-negotiable safeguards:
 * 1. NEVER matches issues from different campus locations.
 * 2. NEVER matches already Resolved issues.
 * 3. NEVER merges if both issues explicitly reference DIFFERENT floors or rooms.
 * 4. Requires strong category + semantic keyword/phrase similarity so unrelated
 *    issues at the same building remain separate.
 */
export function findDuplicateCandidates(
  draft: {
    location: CampusLocationId;
    category: Category;
    description: string;
    locationDetail?: string;
  },
  existingIssues: IssueReport[],
  threshold = 0.42
): DuplicateMatch[] {
  const draftCombined = `${draft.description} ${draft.locationDetail ?? ''}`.trim();
  const draftNorm = normalizeText(draftCombined);
  const draftTokens = extractMeaningfulTokens(draftCombined);
  if (draftTokens.length === 0) return [];

  const draftTokenSet = new Set(draftTokens);
  const draftFloors = extractFloorHints(draftCombined);
  const draftRooms = extractRoomNumbers(draftCombined);

  const candidates: DuplicateMatch[] = [];

  for (const issue of existingIssues) {
    // Safeguard 1: Strict same-location rule
    if (issue.location !== draft.location) continue;
    // Safeguard 2: Only check unresolved issues
    if (issue.status === 'Resolved') continue;

    const existingCombined = `${issue.description} ${issue.locationDetail ?? ''}`.trim();
    const existingNorm = normalizeText(existingCombined);
    const existingTokens = extractMeaningfulTokens(existingCombined);
    if (existingTokens.length === 0) continue;

    // Safeguard 3: Reject if explicit floor hints conflict
    const existingFloors = extractFloorHints(existingCombined);
    if (draftFloors.size > 0 && existingFloors.size > 0) {
      const sharesFloor = Array.from(draftFloors).some((f) =>
        existingFloors.has(f)
      );
      if (!sharesFloor) continue;
    }

    // Safeguard 4: Reject if explicit room numbers conflict
    const existingRooms = extractRoomNumbers(existingCombined);
    if (draftRooms.size > 0 && existingRooms.size > 0) {
      const sharesRoom = Array.from(draftRooms).some((r) =>
        existingRooms.has(r)
      );
      if (!sharesRoom) continue;
    }

    // Token overlap (Jaccard & Containment)
    const sharedTokens = existingTokens.filter((t) => draftTokenSet.has(t));
    if (sharedTokens.length === 0) continue;

    const unionSize = new Set([...draftTokens, ...existingTokens]).size;
    const jaccard = sharedTokens.length / unionSize;
    const containment =
      sharedTokens.length / Math.min(draftTokens.length, existingTokens.length);

    // Bigram string similarity
    const bigram = diceSimilarity(draftNorm, existingNorm);

    // Category alignment boost / penalty
    const sameCategory = issue.category === draft.category;
    if (!sameCategory && sharedTokens.length < 2) continue;

    let score = jaccard * 0.45 + containment * 0.35 + bigram * 0.2;
    if (sameCategory) score += 0.14;

    const sharesFloor =
      draftFloors.size > 0 &&
      existingFloors.size > 0 &&
      Array.from(draftFloors).some((f) => existingFloors.has(f));
    if (sharesFloor) score += 0.08;

    const clampedScore = Math.min(0.99, Number(score.toFixed(2)));

    if (clampedScore >= threshold && (sharedTokens.length >= 2 || containment >= 0.75)) {
      const reasons: string[] = [`Same location (${issue.location})`];
      if (sameCategory) reasons.push(`Same category (${issue.category})`);
      if (sharesFloor) reasons.push('Same floor reference');
      reasons.push(
        `Shared keywords: ${sharedTokens.slice(0, 4).join(', ')}`
      );

      candidates.push({
        issue,
        score: clampedScore,
        reasons,
      });
    }
  }

  return candidates.sort((a, b) => b.score - a.score);
}
