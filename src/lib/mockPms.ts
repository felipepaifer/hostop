import type {
  ReservationChannel,
  ReservationStatus,
} from "@/lib/supabase/database.types";

export interface MockPmsPost {
  userId: number;
  id: number;
  title: string;
  body: string;
}

export interface MockReservationDraft {
  externalId: string;
  guestName: string;
  checkIn: Date;
  checkOut: Date;
  totalRevenue: number;
  status: ReservationStatus;
  channel: ReservationChannel;
}

const FIRST_NAMES = [
  "Maya", "Liam", "Sofia", "Ezra", "Aiden", "Zara", "Lucas", "Mira",
  "Theo", "Iris", "Owen", "Nora", "Kai", "Lila", "Felix", "Ava",
  "Hugo", "Eden", "Mateo", "Cleo",
];

const LAST_NAMES = [
  "Sato", "Almeida", "Khan", "Okafor", "Romero", "Nguyen", "Petit", "Fischer",
  "Costa", "Larsen", "Reyes", "Brown", "Yamada", "Silva", "Ahmed", "Iyer",
  "Walker", "Bauer", "Lopes", "Tanaka",
];

const STATUSES: ReservationStatus[] = [
  "confirmed",
  "confirmed",
  "confirmed",
  "completed",
  "completed",
  "pending",
  "cancelled",
];

const CHANNELS: ReservationChannel[] = [
  "airbnb",
  "airbnb",
  "booking",
  "booking",
  "vrbo",
  "direct",
  "other",
];

/**
 * Tiny seedable PRNG so the same `seed` always produces the same data.
 * Mulberry32. Used by the sync route to make demo data feel realistic
 * but stable for a given org. The single-letter local variables (`state`,
 * `intermediate`) follow the canonical Mulberry32 reference; renaming them
 * to fully-spelled names here so the algorithm reads as a series of
 * deliberate bit operations instead of a wall of letters.
 */
function mulberry32(seed: number) {
  let state = seed >>> 0;
  return function next() {
    state += 0x6d2b79f5;
    let intermediate = Math.imul(state ^ (state >>> 15), 1 | state);
    intermediate ^=
      intermediate + Math.imul(intermediate ^ (intermediate >>> 7), 61 | intermediate);
    return ((intermediate ^ (intermediate >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Picks one element from `items` based on a 0..1 random number, deterministic
 * per `randomFraction`. Wraps so a randomFraction of exactly 1 still maps
 * cleanly into the array.
 */
function pickFromArray<T>(items: T[], randomFraction: number): T {
  return items[Math.floor(randomFraction * items.length) % items.length];
}

/**
 * Transforms posts from jsonplaceholder (or any equivalent shape) into
 * realistic-looking reservation drafts. Deterministic per `seed`.
 */
export function postsToReservations(
  posts: MockPmsPost[],
  seed: number,
  options: { baseNightlyRate: number },
): MockReservationDraft[] {
  const random = mulberry32(seed);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return posts.map((post) => {
    // Pull each random number into a named variable so the role of each
    // draw is obvious at the call site below. Order matters — the PRNG is
    // sequential, so renaming or reordering shifts every downstream value.
    const firstNameDraw = random();
    const lastNameDraw = random();
    const nightsDraw = random();
    const checkInOffsetDraw = random();
    const rateMultiplierDraw = random();

    const firstName = pickFromArray(FIRST_NAMES, firstNameDraw);
    const lastName = pickFromArray(LAST_NAMES, lastNameDraw);

    const nights = 1 + Math.floor(nightsDraw * 7);

    // Distribute check_in across the last 5 months and the next 1 month.
    const checkInOffsetDays = Math.floor(checkInOffsetDraw * 180) - 150;
    const checkIn = new Date(today);
    checkIn.setDate(checkIn.getDate() + checkInOffsetDays);
    const checkOut = new Date(checkIn);
    checkOut.setDate(checkOut.getDate() + nights);

    const rateMultiplier = 0.7 + rateMultiplierDraw * 0.8;
    const totalRevenue = Math.round(
      options.baseNightlyRate * nights * rateMultiplier,
    );

    const status = pickFromArray(STATUSES, random());
    const channel = pickFromArray(CHANNELS, random());

    return {
      externalId: `pms-${post.id}`,
      guestName: `${firstName} ${lastName}`,
      checkIn,
      checkOut,
      totalRevenue,
      status,
      channel,
    };
  });
}

/**
 * Generates `count` posts locally without any network call. Used as a
 * fallback when jsonplaceholder is unreachable, and to easily seed `count`
 * past 100 (jsonplaceholder maxes out at 100).
 */
export function generateLocalPosts(count: number, seed: number): MockPmsPost[] {
  const random = mulberry32(seed);
  return Array.from({ length: count }, (_, index) => ({
    userId: 1 + Math.floor(random() * 10),
    id: index + 1,
    title: `local-${index + 1}`,
    body: "",
  }));
}
