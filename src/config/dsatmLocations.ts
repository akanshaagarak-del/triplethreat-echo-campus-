import { APPROVED_LOCATIONS, type CampusLocationId } from '../types/echo';

export { APPROVED_LOCATIONS, type CampusLocationId };

export interface BuildingRect {
  x: number;
  y: number;
  width: number;
  height: number;
  rx?: number;
}

export interface DsatmLocation {
  id: CampusLocationId;
  displayName: CampusLocationId;
  shortLabel: string;
  rect: BuildingRect;
  wings: BuildingRect[];
  roofStyle: 'terracotta' | 'sandstone' | 'slate' | 'cream';
  labelX: number;
  labelY: number;
  pinX: number;
  pinY: number;
  calloutOffset?: { dx: number; dy: number };
}

export const DSATM_MAP_VIEWBOX = {
  width: 1000,
  height: 560,
} as const;

/**
 * STRICT APPROVED DSATM CAMPUS LOCATIONS (EXACTLY 11).
 * Positioned to match the exact satellite campus layout in the user's reference screenshot:
 *   North of Central Avenue: B Block, A Block, M Block, C Block
 *   South of Central Avenue: Auditorium, Activity Center, Canteen, Library, Girls Hostel, Boys Hostel 1
 *   Far East across the road & forest: Boys Hostel 2
 */
export const DSATM_LOCATIONS: readonly DsatmLocation[] = [
  {
    id: 'B Block',
    displayName: 'B Block',
    shortLabel: 'B Block',
    rect: { x: 236, y: 120, width: 132, height: 52, rx: 4 },
    wings: [
      { x: 242, y: 125, width: 58, height: 42, rx: 2 },
      { x: 306, y: 125, width: 56, height: 42, rx: 2 },
    ],
    roofStyle: 'slate',
    labelX: 302,
    labelY: 120,
    pinX: 302,
    pinY: 146,
    calloutOffset: { dx: 0, dy: -36 },
  },
  {
    id: 'A Block',
    displayName: 'A Block',
    shortLabel: 'A Block',
    rect: { x: 222, y: 186, width: 176, height: 68, rx: 4 },
    wings: [
      { x: 230, y: 193, width: 78, height: 54, rx: 2 },
      { x: 314, y: 193, width: 76, height: 54, rx: 2 },
    ],
    roofStyle: 'terracotta',
    labelX: 256,
    labelY: 254,
    pinX: 310,
    pinY: 218,
    calloutOffset: { dx: 36, dy: -16 },
  },
  {
    id: 'M Block',
    displayName: 'M Block',
    shortLabel: 'M Block',
    rect: { x: 424, y: 186, width: 112, height: 68, rx: 4 },
    wings: [
      { x: 432, y: 193, width: 46, height: 54, rx: 2 },
      { x: 484, y: 193, width: 44, height: 54, rx: 2 },
    ],
    roofStyle: 'sandstone',
    labelX: 480,
    labelY: 254,
    pinX: 480,
    pinY: 216,
    calloutOffset: { dx: 0, dy: -38 },
  },
  {
    id: 'C Block',
    displayName: 'C Block',
    shortLabel: 'C Block',
    rect: { x: 576, y: 112, width: 116, height: 162, rx: 4 },
    wings: [
      { x: 584, y: 120, width: 100, height: 64, rx: 2 },
      { x: 584, y: 192, width: 46, height: 74, rx: 2 },
      { x: 636, y: 192, width: 48, height: 74, rx: 2 },
    ],
    roofStyle: 'cream',
    labelX: 634,
    labelY: 274,
    pinX: 634,
    pinY: 184,
    calloutOffset: { dx: 18, dy: -28 },
  },
  {
    id: 'Auditorium',
    displayName: 'Auditorium',
    shortLabel: 'Auditorium',
    rect: { x: 158, y: 344, width: 70, height: 74, rx: 5 },
    wings: [{ x: 165, y: 352, width: 56, height: 58, rx: 3 }],
    roofStyle: 'sandstone',
    labelX: 193,
    labelY: 418,
    pinX: 193,
    pinY: 378,
    calloutOffset: { dx: 12, dy: 42 },
  },
  {
    id: 'Activity Center',
    displayName: 'Activity Center',
    shortLabel: 'Activity Center',
    rect: { x: 244, y: 344, width: 86, height: 74, rx: 4 },
    wings: [
      { x: 251, y: 352, width: 34, height: 58, rx: 2 },
      { x: 289, y: 352, width: 34, height: 58, rx: 2 },
    ],
    roofStyle: 'terracotta',
    labelX: 292,
    labelY: 418,
    pinX: 287,
    pinY: 378,
    calloutOffset: { dx: 0, dy: 42 },
  },
  {
    id: 'Canteen',
    displayName: 'Canteen',
    shortLabel: 'Canteen',
    rect: { x: 342, y: 344, width: 98, height: 76, rx: 4 },
    wings: [
      { x: 350, y: 352, width: 38, height: 60, rx: 2 },
      { x: 394, y: 352, width: 38, height: 60, rx: 2 },
    ],
    roofStyle: 'sandstone',
    labelX: 391,
    labelY: 420,
    pinX: 391,
    pinY: 378,
    calloutOffset: { dx: 0, dy: 42 },
  },
  {
    id: 'Library',
    displayName: 'Library',
    shortLabel: 'Library',
    rect: { x: 462, y: 344, width: 94, height: 76, rx: 4 },
    wings: [{ x: 470, y: 352, width: 78, height: 60, rx: 3 }],
    roofStyle: 'slate',
    labelX: 509,
    labelY: 420,
    pinX: 509,
    pinY: 378,
    calloutOffset: { dx: 0, dy: 42 },
  },
  {
    id: 'Girls Hostel',
    displayName: 'Girls Hostel',
    shortLabel: 'Girls Hostel',
    rect: { x: 576, y: 344, width: 68, height: 78, rx: 4 },
    wings: [{ x: 583, y: 352, width: 54, height: 62, rx: 2 }],
    roofStyle: 'cream',
    labelX: 606,
    labelY: 422,
    pinX: 610,
    pinY: 378,
    calloutOffset: { dx: -8, dy: 44 },
  },
  {
    id: 'Boys Hostel 1',
    displayName: 'Boys Hostel 1',
    shortLabel: 'Boys Hostel 1',
    rect: { x: 650, y: 344, width: 68, height: 78, rx: 4 },
    wings: [{ x: 657, y: 352, width: 54, height: 62, rx: 2 }],
    roofStyle: 'sandstone',
    labelX: 686,
    labelY: 422,
    pinX: 684,
    pinY: 378,
    calloutOffset: { dx: 6, dy: 44 },
  },
  {
    id: 'Boys Hostel 2',
    displayName: 'Boys Hostel 2',
    shortLabel: 'Boys Hostel 2',
    rect: { x: 822, y: 274, width: 112, height: 108, rx: 4 },
    wings: [
      { x: 830, y: 282, width: 96, height: 42, rx: 2 },
      { x: 830, y: 330, width: 46, height: 44, rx: 2 },
      { x: 882, y: 330, width: 44, height: 44, rx: 2 },
    ],
    roofStyle: 'cream',
    labelX: 878,
    labelY: 382,
    pinX: 878,
    pinY: 320,
    calloutOffset: { dx: -10, dy: -40 },
  },
] as const;

export const LOCATION_MAP: Record<CampusLocationId, DsatmLocation> =
  DSATM_LOCATIONS.reduce(
    (acc, loc) => {
      acc[loc.id] = loc;
      return acc;
    },
    {} as Record<CampusLocationId, DsatmLocation>
  );

export interface TreeCluster {
  x: number;
  y: number;
  r: number;
  tone: 0 | 1 | 2 | 3;
}

/**
 * Dense realistic satellite forest canopy around the lower campus and east flanks,
 * matching the lush dark emerald foliage in the user's reference screenshot.
 */
export const CAMPUS_TREE_CLUSTERS: readonly TreeCluster[] = [
  // Dense south-east & south forest belt
  { x: 185, y: 472, r: 22, tone: 1 },
  { x: 222, y: 486, r: 26, tone: 0 },
  { x: 268, y: 470, r: 24, tone: 2 },
  { x: 306, y: 498, r: 28, tone: 0 },
  { x: 348, y: 476, r: 23, tone: 1 },
  { x: 392, y: 504, r: 27, tone: 3 },
  { x: 438, y: 482, r: 25, tone: 0 },
  { x: 480, y: 508, r: 28, tone: 1 },
  { x: 526, y: 478, r: 24, tone: 2 },
  { x: 566, y: 500, r: 26, tone: 0 },
  { x: 612, y: 484, r: 29, tone: 3 },
  { x: 658, y: 508, r: 27, tone: 1 },
  { x: 702, y: 486, r: 25, tone: 0 },
  { x: 748, y: 470, r: 28, tone: 2 },
  { x: 794, y: 496, r: 30, tone: 0 },
  { x: 842, y: 472, r: 26, tone: 1 },
  { x: 890, y: 498, r: 32, tone: 3 },
  { x: 942, y: 478, r: 28, tone: 0 },
  { x: 978, y: 512, r: 30, tone: 1 },
  // Deep lower edge fill
  { x: 196, y: 536, r: 28, tone: 0 },
  { x: 256, y: 540, r: 32, tone: 3 },
  { x: 324, y: 544, r: 28, tone: 1 },
  { x: 386, y: 548, r: 30, tone: 0 },
  { x: 454, y: 540, r: 32, tone: 2 },
  { x: 520, y: 546, r: 30, tone: 0 },
  { x: 590, y: 542, r: 28, tone: 1 },
  { x: 654, y: 548, r: 30, tone: 3 },
  { x: 726, y: 538, r: 34, tone: 0 },
  { x: 804, y: 544, r: 32, tone: 1 },
  { x: 876, y: 546, r: 30, tone: 2 },
  { x: 948, y: 544, r: 34, tone: 0 },
  // Right forest corridor between C Block & Boys Hostel 2
  { x: 762, y: 120, r: 20, tone: 1 },
  { x: 802, y: 138, r: 22, tone: 0 },
  { x: 846, y: 118, r: 25, tone: 2 },
  { x: 896, y: 134, r: 24, tone: 1 },
  { x: 948, y: 122, r: 26, tone: 0 },
  { x: 774, y: 186, r: 22, tone: 3 },
  { x: 822, y: 196, r: 20, tone: 1 },
  { x: 874, y: 184, r: 23, tone: 2 },
  { x: 932, y: 194, r: 26, tone: 0 },
  { x: 772, y: 246, r: 20, tone: 0 },
  { x: 766, y: 318, r: 22, tone: 1 },
  { x: 768, y: 392, r: 24, tone: 2 },
  { x: 816, y: 422, r: 22, tone: 0 },
  { x: 876, y: 428, r: 24, tone: 3 },
  { x: 936, y: 420, r: 26, tone: 1 },
  { x: 974, y: 348, r: 24, tone: 0 },
  { x: 978, y: 264, r: 22, tone: 2 },
  // Campus interior accent trees (small, non-overlapping)
  { x: 182, y: 146, r: 14, tone: 2 },
  { x: 176, y: 226, r: 13, tone: 1 },
  { x: 174, y: 368, r: 14, tone: 2 },
  { x: 388, y: 172, r: 10, tone: 3 },
  { x: 546, y: 140, r: 13, tone: 1 },
  { x: 552, y: 230, r: 12, tone: 2 },
  { x: 326, y: 440, r: 13, tone: 1 },
  { x: 452, y: 442, r: 13, tone: 2 },
  { x: 562, y: 440, r: 12, tone: 0 },
  // West edge trees outside avenue
  { x: 60, y: 144, r: 22, tone: 1 },
  { x: 48, y: 232, r: 24, tone: 0 },
  { x: 56, y: 320, r: 20, tone: 2 },
  { x: 48, y: 424, r: 26, tone: 0 },
  { x: 62, y: 504, r: 28, tone: 1 },
];

export function isApprovedLocation(value: string): value is CampusLocationId {
  return (APPROVED_LOCATIONS as readonly string[]).includes(value);
}

/** Maps legacy location labels (e.g. "Block A") into the 11 approved names. */
export function normalizeLegacyLocation(raw: string): CampusLocationId | null {
  const cleaned = raw.trim().toLowerCase();
  const map: Record<string, CampusLocationId> = {
    'a block': 'A Block',
    'block a': 'A Block',
    'b block': 'B Block',
    'block b': 'B Block',
    'm block': 'M Block',
    'block m': 'M Block',
    'c block': 'C Block',
    'block c': 'C Block',
    'girls hostel': 'Girls Hostel',
    'girl hostel': 'Girls Hostel',
    'boys hostel 1': 'Boys Hostel 1',
    'boy hostel 1': 'Boys Hostel 1',
    'boys hostel': 'Boys Hostel 1',
    'boys hostel 2': 'Boys Hostel 2',
    'boy hostel 2': 'Boys Hostel 2',
    canteen: 'Canteen',
    cafeteria: 'Canteen',
    library: 'Library',
    'activity center': 'Activity Center',
    'activity centre': 'Activity Center',
    auditorium: 'Auditorium',
  };
  return map[cleaned] ?? null;
}
