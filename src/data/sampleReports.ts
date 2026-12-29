import type { ActivityEvent, EchoDatabaseState, IssuePhoto, IssueReport } from '../types/echo';
import { normalizeText } from '../utils/clustering';

/**
 * Generates clean local SVG data-URL sample photographs so hackathon judges
 * can immediately see realistic photo previews on demo hotspots without
 * relying on external image hosts or broken placeholder links.
 */
function makeDemoPhoto(
  title: string,
  subtitle: string,
  accentHex: string,
  bgStart: string,
  bgEnd: string,
  fileName: string
): IssuePhoto {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bgStart}" />
        <stop offset="100%" stop-color="${bgEnd}" />
      </linearGradient>
    </defs>
    <rect width="800" height="500" fill="url(#bg)"/>
    <rect x="44" y="44" width="712" height="412" rx="16" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="2" stroke-dasharray="10 8"/>
    <circle cx="400" cy="195" r="56" fill="${accentHex}" fill-opacity="0.2" stroke="${accentHex}" stroke-width="3"/>
    <path d="M376 195h48M400 171v48" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>
    <text x="400" y="305" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="30" font-weight="700" fill="#FFFFFF">${title}</text>
    <text x="400" y="346" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="18" fill="rgba(255,255,255,0.78)">${subtitle}</text>
    <rect x="260" y="380" width="280" height="36" rx="18" fill="rgba(15,23,42,0.55)"/>
    <text x="400" y="403" text-anchor="middle" font-family="monospace" font-size="13" fill="rgba(255,255,255,0.85)">ILLUSTRATIVE DEMO ATTACHMENT</text>
  </svg>`;

  const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  return {
    dataUrl: encoded,
    fileName,
    mimeType: 'image/png',
    sizeBytes: encoded.length,
    uploadedAt: new Date().toISOString(),
  };
}

function hoursAgo(h: number): string {
  return new Date(Date.now() - h * 60 * 60 * 1000).toISOString();
}

export function createSeedDatabaseState(): EchoDatabaseState {
  const issues: IssueReport[] = [
    {
      id: 'ECHO-1001',
      location: 'A Block',
      locationDetail: '2nd floor corridor beside Room 204',
      category: 'Water Supply',
      description: 'Water cooler on the second floor of A Block is not working and dispensing warm trickles.',
      normalizedText: normalizeText('Water cooler on the second floor of A Block is not working and dispensing warm trickles.'),
      matchedKeywords: ['water cooler', 'water'],
      matchType: 'phrase',
      severity: 'Critical',
      safetyEscalated: false,
      status: 'In Progress',
      confirmations: 7,
      confirmedBy: ['seed-1', 'seed-2', 'seed-3', 'seed-4', 'seed-5', 'seed-6', 'seed-7'],
      photo: makeDemoPhoto(
        'A Block — 2nd Floor Cooler',
        'No chilled drinking water output reported by 7 students',
        '#0EA5E9',
        '#0F2942',
        '#0B1526',
        'a-block-water-cooler-demo.png'
      ),
      isSample: true,
      sampleKey: 'seed-a-water',
      createdAt: hoursAgo(28),
      updatedAt: hoursAgo(2),
      lastConfirmedAt: hoursAgo(2),
    },
    {
      id: 'ECHO-1002',
      location: 'B Block',
      locationDetail: 'Ground floor staircase electrical panel',
      category: 'Electricity',
      description: 'Exposed wire hanging near the staircase switch board on B Block ground floor.',
      normalizedText: normalizeText('Exposed wire hanging near the staircase switch board on B Block ground floor.'),
      matchedKeywords: ['exposed wire', 'switch board'],
      matchType: 'phrase',
      severity: 'Critical',
      safetyEscalated: true,
      status: 'Under Review',
      confirmations: 5,
      confirmedBy: ['seed-1', 'seed-2', 'seed-3', 'seed-4', 'seed-5'],
      photo: makeDemoPhoto(
        'B Block — Electrical Hazard',
        'Loose switch board wire near ground floor stairs',
        '#EF4444',
        '#3B1219',
        '#17111C',
        'b-block-wiring-demo.png'
      ),
      isSample: true,
      sampleKey: 'seed-b-electric',
      createdAt: hoursAgo(19),
      updatedAt: hoursAgo(1),
      lastConfirmedAt: hoursAgo(1),
    },
    {
      id: 'ECHO-1003',
      location: 'M Block',
      locationDetail: '3rd floor Room 306',
      category: 'Classroom Maintenance',
      description: 'Ceiling projector flickers constantly and turns off mid-lecture during morning classes.',
      normalizedText: normalizeText('Ceiling projector flickers constantly and turns off mid-lecture during morning classes.'),
      matchedKeywords: ['projector'],
      matchType: 'keyword',
      severity: 'High',
      safetyEscalated: false,
      status: 'Reported',
      confirmations: 3,
      confirmedBy: ['seed-1', 'seed-2', 'seed-3'],
      isSample: true,
      sampleKey: 'seed-m-projector',
      createdAt: hoursAgo(14),
      updatedAt: hoursAgo(5),
      lastConfirmedAt: hoursAgo(5),
    },
    {
      id: 'ECHO-1004',
      location: 'Library',
      locationDetail: 'First floor silent reading hall',
      category: 'Wi-Fi & Internet',
      description: 'Campus Wi-Fi keeps disconnecting in the Library reading hall every 10 minutes.',
      normalizedText: normalizeText('Campus Wi-Fi keeps disconnecting in the Library reading hall every 10 minutes.'),
      matchedKeywords: ['wifi', 'keeps disconnecting'],
      matchType: 'phrase',
      severity: 'High',
      safetyEscalated: false,
      status: 'In Progress',
      confirmations: 6,
      confirmedBy: ['seed-1', 'seed-2', 'seed-3', 'seed-4', 'seed-5', 'seed-6'],
      isSample: true,
      sampleKey: 'seed-lib-wifi',
      createdAt: hoursAgo(40),
      updatedAt: hoursAgo(4),
      lastConfirmedAt: hoursAgo(4),
    },
    {
      id: 'ECHO-1005',
      location: 'C Block',
      locationDetail: '1st floor west washroom',
      category: 'Washroom Maintenance',
      description: 'Washroom drain blocked and flush broken in C Block first floor west corridor.',
      normalizedText: normalizeText('Washroom drain blocked and flush broken in C Block first floor west corridor.'),
      matchedKeywords: ['washroom', 'drain blocked', 'flush broken'],
      matchType: 'phrase',
      severity: 'High',
      safetyEscalated: false,
      status: 'Under Review',
      confirmations: 3,
      confirmedBy: ['seed-1', 'seed-2', 'seed-3'],
      isSample: true,
      sampleKey: 'seed-c-washroom',
      createdAt: hoursAgo(22),
      updatedAt: hoursAgo(7),
      lastConfirmedAt: hoursAgo(7),
    },
    {
      id: 'ECHO-1006',
      location: 'Canteen',
      locationDetail: 'Outdoor seating corner',
      category: 'Cleanliness',
      description: 'Overflowing dustbin and spilled food waste near the Canteen seating tables.',
      normalizedText: normalizeText('Overflowing dustbin and spilled food waste near the Canteen seating tables.'),
      matchedKeywords: ['dustbin', 'food waste', 'spilled food'],
      matchType: 'phrase',
      severity: 'Medium',
      safetyEscalated: false,
      status: 'Reported',
      confirmations: 2,
      confirmedBy: ['seed-1', 'seed-2'],
      photo: makeDemoPhoto(
        'Canteen — Waste Bin Overflow',
        'Outdoor seating area requires clearing',
        '#F59E0B',
        '#36240B',
        '#17171B',
        'canteen-bin-demo.png'
      ),
      isSample: true,
      sampleKey: 'seed-canteen-clean',
      createdAt: hoursAgo(9),
      updatedAt: hoursAgo(3),
      lastConfirmedAt: hoursAgo(3),
    },
    {
      id: 'ECHO-1007',
      location: 'Girls Hostel',
      locationDetail: 'Wing B 4th floor',
      category: 'Water Supply',
      description: 'Hot water geyser not heating during morning hours on the 4th floor of Girls Hostel.',
      normalizedText: normalizeText('Hot water geyser not heating during morning hours on the 4th floor of Girls Hostel.'),
      matchedKeywords: ['hot water', 'geyser'],
      matchType: 'phrase',
      severity: 'High',
      safetyEscalated: false,
      status: 'In Progress',
      confirmations: 4,
      confirmedBy: ['seed-1', 'seed-2', 'seed-3', 'seed-4'],
      isSample: true,
      sampleKey: 'seed-gh-water',
      createdAt: hoursAgo(31),
      updatedAt: hoursAgo(6),
      lastConfirmedAt: hoursAgo(6),
    },
    {
      id: 'ECHO-1008',
      location: 'Boys Hostel 1',
      locationDetail: '2nd floor study corridor',
      category: 'Wi-Fi & Internet',
      description: 'Weak Wi-Fi signal and slow internet speed in Boys Hostel 1 second floor rooms.',
      normalizedText: normalizeText('Weak Wi-Fi signal and slow internet speed in Boys Hostel 1 second floor rooms.'),
      matchedKeywords: ['wifi', 'slow internet', 'signal'],
      matchType: 'phrase',
      severity: 'Medium',
      safetyEscalated: false,
      status: 'Reported',
      confirmations: 2,
      confirmedBy: ['seed-1', 'seed-2'],
      isSample: true,
      sampleKey: 'seed-bh1-wifi',
      createdAt: hoursAgo(16),
      updatedAt: hoursAgo(12),
      lastConfirmedAt: hoursAgo(12),
    },
    {
      id: 'ECHO-1009',
      location: 'Boys Hostel 2',
      locationDetail: 'Ground floor entrance door',
      category: 'Infrastructure',
      description: 'Main corridor door hinge loose and lock fails to latch properly at Boys Hostel 2.',
      normalizedText: normalizeText('Main corridor door hinge loose and lock fails to latch properly at Boys Hostel 2.'),
      matchedKeywords: ['door', 'hinge', 'lock'],
      matchType: 'keyword',
      severity: 'Medium',
      safetyEscalated: false,
      status: 'Resolved',
      confirmations: 3,
      confirmedBy: ['seed-1', 'seed-2', 'seed-3'],
      isSample: true,
      sampleKey: 'seed-bh2-door',
      createdAt: hoursAgo(72),
      updatedAt: hoursAgo(10),
      resolvedAt: hoursAgo(10),
    },
    {
      id: 'ECHO-1010',
      location: 'Activity Center',
      locationDetail: 'Indoor table tennis bay',
      category: 'Electricity',
      description: 'Two ceiling tube lights flickering and one fan regulator unresponsive in Activity Center.',
      normalizedText: normalizeText('Two ceiling tube lights flickering and one fan regulator unresponsive in Activity Center.'),
      matchedKeywords: ['lights', 'fan'],
      matchType: 'keyword',
      severity: 'Medium',
      safetyEscalated: false,
      status: 'Resolved',
      confirmations: 2,
      confirmedBy: ['seed-1', 'seed-2'],
      isSample: true,
      sampleKey: 'seed-act-lights',
      createdAt: hoursAgo(64),
      updatedAt: hoursAgo(8),
      resolvedAt: hoursAgo(8),
    },
    {
      id: 'ECHO-1011',
      location: 'Auditorium',
      locationDetail: 'Stage left audio rack',
      category: 'Classroom Maintenance',
      description: 'Wireless microphone crackles and AC vents blow warm air inside Auditorium.',
      normalizedText: normalizeText('Wireless microphone crackles and AC vents blow warm air inside Auditorium.'),
      matchedKeywords: ['microphone', 'ac'],
      matchType: 'keyword',
      severity: 'High',
      safetyEscalated: false,
      status: 'Under Review',
      confirmations: 3,
      confirmedBy: ['seed-1', 'seed-2', 'seed-3'],
      isSample: true,
      sampleKey: 'seed-aud-av',
      createdAt: hoursAgo(26),
      updatedAt: hoursAgo(9),
      lastConfirmedAt: hoursAgo(9),
    },
  ];

  const activities: ActivityEvent[] = [
    {
      id: 'act-seed-1',
      issueId: 'ECHO-1002',
      type: 'confirmed',
      location: 'B Block',
      category: 'Electricity',
      message: '+1 confirmation added to exposed wire report in B Block (5 total)',
      timestamp: hoursAgo(1),
    },
    {
      id: 'act-seed-2',
      issueId: 'ECHO-1001',
      type: 'confirmed',
      location: 'A Block',
      category: 'Water Supply',
      message: '+1 confirmation added to 2nd floor water cooler in A Block (7 total)',
      timestamp: hoursAgo(2),
    },
    {
      id: 'act-seed-3',
      issueId: 'ECHO-1006',
      type: 'reported',
      location: 'Canteen',
      category: 'Cleanliness',
      message: 'New photo report submitted for overflowing dustbin at Canteen',
      timestamp: hoursAgo(3),
    },
    {
      id: 'act-seed-4',
      issueId: 'ECHO-1010',
      type: 'resolved',
      location: 'Activity Center',
      category: 'Electricity',
      message: 'Marked lighting issue at Activity Center as Resolved',
      timestamp: hoursAgo(8),
    },
    {
      id: 'act-seed-5',
      issueId: 'ECHO-1009',
      type: 'resolved',
      location: 'Boys Hostel 2',
      category: 'Infrastructure',
      message: 'Door hinge & lock repair completed at Boys Hostel 2',
      timestamp: hoursAgo(10),
    },
  ];

  return {
    version: 2,
    issues,
    activities,
    nextSequence: 1012,
  };
}

export const QUICK_REPORT_SCENARIOS = [
  {
    label: 'Duplicate test (A Block cooler)',
    location: 'A Block' as const,
    locationDetail: '2nd floor near Room 204',
    category: 'Water Supply' as const,
    description: "The water cooler on A Block's second floor has stopped working.",
  },
  {
    label: 'New Wi-Fi issue (C Block)',
    location: 'C Block' as const,
    locationDetail: '2nd floor seminar room',
    category: 'Wi-Fi & Internet' as const,
    description: 'No internet connection on campus Wi-Fi inside C Block seminar room.',
  },
  {
    label: 'Safety test (Library)',
    location: 'Library' as const,
    locationDetail: 'Entrance staircase',
    category: 'Electricity' as const,
    description: 'Sparks noticed from a loose plug point near the Library entrance stairs.',
  },
] as const;
