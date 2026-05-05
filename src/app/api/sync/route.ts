import axios from "axios";
import { NextResponse } from "next/server";
import {
  getServerSupabaseClient,
  getServiceRoleSupabaseClient,
} from "@/lib/supabase/serverClient";
import {
  generateLocalPosts,
  postsToReservations,
  type MockPmsPost,
} from "@/lib/mockPms";

export const runtime = "nodejs";

const TARGET_RESERVATIONS = 50;
const BATCH_SIZE = 10;
const RATE_LIMIT_DELAY_MS = 100;

/**
 * Public mock REST API we use to simulate "pulling reservations from a
 * real Property Management System". Free, no auth, ~3B requests/month
 * uptime. See https://jsonplaceholder.typicode.com/.
 *
 * Kept as a base URL (rather than a fully-qualified `/posts` endpoint)
 * so we can grow into other JSONPlaceholder resources later (e.g.
 * `/users` for guest seed data) without re-defining the host.
 */
const MOCK_PMS_BASE_URL = "https://jsonplaceholder.typicode.com";

const SAMPLE_UNITS = [
  { nickname: "Sunset Loft",    city: "Lisbon",        bedrooms: 1, baseNightlyRate: 145 },
  { nickname: "Harbor View",    city: "Porto",         bedrooms: 2, baseNightlyRate: 185 },
  { nickname: "Old Town Studio",city: "Madrid",        bedrooms: 1, baseNightlyRate: 160 },
  { nickname: "Gothic Quarter", city: "Barcelona",     bedrooms: 2, baseNightlyRate: 210 },
  { nickname: "Coastal Retreat",city: "Faro",          bedrooms: 3, baseNightlyRate: 240 },
]

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchMockPosts(): Promise<MockPmsPost[]> {
  try {
    // Bypass any caching layer with a short timeout — if the public mock
    // is slow or down, the catch below falls back to deterministic local
    // data so a sync still succeeds.
    const { data } = await axios.get<MockPmsPost[]>(
      `${MOCK_PMS_BASE_URL}/posts`,
      { timeout: 5_000 },
    );
    return data.slice(0, TARGET_RESERVATIONS);
  } catch {
    return generateLocalPosts(TARGET_RESERVATIONS, 42);
  }
}

export async function POST() {
  const supabase = getServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Look up the org for this user via RLS-scoped query.
  const { data: appUser, error: appUserError } = await supabase
    .from("app_users")
    .select("org_id")
    .eq("id", user.id)
    .single();
  if (appUserError || !appUser) {
    return NextResponse.json(
      { error: "No organization found for user." },
      { status: 400 },
    );
  }
  const orgId = appUser.org_id;

  // From here on we use the privileged service-role client but always
  // explicitly pass org_id, so we can never leak data across tenants.
  const admin = getServiceRoleSupabaseClient();

  // Make sure the org has at least a couple of units to attach reservations to.
  const { data: existingUnits, error: unitsError } = await admin
    .from("units")
    .select("id, base_nightly_rate")
    .eq("org_id", orgId);
  if (unitsError) {
    return NextResponse.json({ error: unitsError.message }, { status: 500 });
  }

  let units = existingUnits ?? [];
  if (units.length === 0) {
    const insertPayload = SAMPLE_UNITS.map((sample) => ({
      ...sample,
      org_id: orgId,
    }));
    const { data: created, error: createUnitsError } = await admin
      .from("units")
      .insert(
        insertPayload.map((sample) => ({
          org_id: sample.org_id,
          nickname: sample.nickname,
          city: sample.city,
          bedrooms: sample.bedrooms,
          base_nightly_rate: sample.baseNightlyRate,
        })),
      )
      .select("id, base_nightly_rate");
    if (createUnitsError) {
      return NextResponse.json({ error: createUnitsError.message }, { status: 500 });
    }
    units = created ?? [];
  }

  const posts = await fetchMockPosts();

  // Use the average nightly rate across this org's units to scale revenue.
  const averageNightlyRate =
    units.reduce(
      (sum, unit) => sum + Number(unit.base_nightly_rate ?? 0),
      0,
    ) / Math.max(1, units.length);

  // Seed with the org id (hashed to a number) so each org gets stable but
  // distinct demo data on repeated syncs.
  const seed = hashString(orgId);
  const drafts = postsToReservations(posts, seed, {
    baseNightlyRate: averageNightlyRate,
  });

  let insertedCount = 0;
  let updatedCount = 0;
  let processedCount = 0;

  for (
    let batchStartIndex = 0;
    batchStartIndex < drafts.length;
    batchStartIndex += BATCH_SIZE
  ) {
    const batch = drafts.slice(batchStartIndex, batchStartIndex + BATCH_SIZE);
    const rows = batch.map((draft, indexInBatch) => {
      const unit = units[(batchStartIndex + indexInBatch) % units.length];
      return {
        org_id: orgId,
        unit_id: unit.id,
        external_id: draft.externalId,
        guest_name: draft.guestName,
        check_in: draft.checkIn.toISOString().slice(0, 10),
        check_out: draft.checkOut.toISOString().slice(0, 10),
        total_revenue: draft.totalRevenue,
        status: draft.status,
        channel: draft.channel,
      };
    });

    // upsert on (org_id, external_id) - preserves existing rows and updates fields.
    const { data: upserted, error: upsertError } = await admin
      .from("reservations")
      .upsert(rows, {
        onConflict: "org_id,external_id",
        ignoreDuplicates: false,
      })
      .select("id, created_at, updated_at");
    if (upsertError) {
      return NextResponse.json({ error: upsertError.message }, { status: 500 });
    }

    for (const row of upserted ?? []) {
      processedCount += 1;
      // Heuristic: created_at == updated_at means a fresh insert.
      if (row.created_at === row.updated_at) insertedCount += 1;
      else updatedCount += 1;
    }

    // Simulated rate-limiting between batches per the spec.
    if (batchStartIndex + BATCH_SIZE < drafts.length) {
      await delay(RATE_LIMIT_DELAY_MS);
    }
  }

  return NextResponse.json({
    syncedCount: processedCount,
    insertedCount,
    updatedCount,
  });
}

/**
 * 32-bit FNV-1a hash. Used to derive a stable seed from the org id so
 * each org gets repeatable but distinct demo reservations on every sync.
 *
 * The two magic numbers are the published FNV-1a constants for the 32-bit
 * variant (offset basis + prime); naming them spelled-out so the algorithm
 * is self-documenting.
 *
 * Reference: http://www.isthe.com/chongo/tech/comp/fnv/
 */
const FNV_OFFSET_BASIS_32 = 0x811c9dc5; // 2166136261
const FNV_PRIME_32 = 0x01000193; //          16777619

function hashString(input: string): number {
  let hash = FNV_OFFSET_BASIS_32;
  for (let charIndex = 0; charIndex < input.length; charIndex++) {
    hash ^= input.charCodeAt(charIndex);
    hash = Math.imul(hash, FNV_PRIME_32);
  }
  // `>>> 0` coerces the signed-int result back into an unsigned 32-bit number
  // so the seed we hand to the PRNG is always non-negative.
  return hash >>> 0;
}
