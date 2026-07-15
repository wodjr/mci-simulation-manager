import { neon } from '@neondatabase/serverless';
import type { CasualtyProfile, SimulationData, SimulationHistoryEntry } from '@/types/project';

const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.DATABASE_URL_UNPOOLED;

if (!connectionString) {
  throw new Error('DATABASE_URL (or POSTGRES_URL) environment variable is not set.');
}

export const sql = neon(connectionString, { fetchOptions: { cache: 'no-store' } });

let schemaReady: Promise<void> | null = null;

export function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS simulations (
          id UUID PRIMARY KEY,
          saved_at TIMESTAMPTZ NOT NULL,
          updated_at TIMESTAMPTZ,
          data JSONB NOT NULL
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS casualty_overrides (
          casualty_id TEXT PRIMARY KEY,
          profile JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
    })();
  }
  return schemaReady;
}

type SimulationRow = {
  id: string;
  saved_at: string;
  updated_at: string | null;
  data: SimulationData;
};

function rowToEntry(row: SimulationRow): SimulationHistoryEntry {
  return {
    id: row.id,
    savedAt: row.saved_at,
    updatedAt: row.updated_at ?? undefined,
    data: row.data
  };
}

export async function listSimulations(): Promise<SimulationHistoryEntry[]> {
  await ensureSchema();
  const rows = (await sql`SELECT id, saved_at, updated_at, data FROM simulations ORDER BY saved_at DESC`) as SimulationRow[];
  return rows.map(rowToEntry);
}

export async function getSimulation(id: string): Promise<SimulationHistoryEntry | null> {
  await ensureSchema();
  const rows = (await sql`SELECT id, saved_at, updated_at, data FROM simulations WHERE id = ${id}`) as SimulationRow[];
  return rows[0] ? rowToEntry(rows[0]) : null;
}

export async function insertSimulation(entry: SimulationHistoryEntry): Promise<SimulationHistoryEntry> {
  await ensureSchema();
  const rows = (await sql`
    INSERT INTO simulations (id, saved_at, updated_at, data)
    VALUES (${entry.id}, ${entry.savedAt}, ${entry.updatedAt ?? null}, ${JSON.stringify(entry.data)})
    ON CONFLICT (id) DO UPDATE SET saved_at = EXCLUDED.saved_at, updated_at = EXCLUDED.updated_at, data = EXCLUDED.data
    RETURNING id, saved_at, updated_at, data
  `) as SimulationRow[];
  return rowToEntry(rows[0]);
}

export async function updateSimulation(id: string, data: SimulationData): Promise<SimulationHistoryEntry | null> {
  await ensureSchema();
  const rows = (await sql`
    UPDATE simulations
    SET data = ${JSON.stringify(data)}, updated_at = now()
    WHERE id = ${id}
    RETURNING id, saved_at, updated_at, data
  `) as SimulationRow[];
  return rows[0] ? rowToEntry(rows[0]) : null;
}

export async function deleteSimulation(id: string): Promise<void> {
  await ensureSchema();
  await sql`DELETE FROM simulations WHERE id = ${id}`;
}

export async function clearSimulations(): Promise<void> {
  await ensureSchema();
  await sql`DELETE FROM simulations`;
}

export async function listCasualtyOverrides(): Promise<Record<string, CasualtyProfile>> {
  await ensureSchema();
  const rows = (await sql`SELECT casualty_id, profile FROM casualty_overrides`) as {
    casualty_id: string;
    profile: CasualtyProfile;
  }[];
  const overrides: Record<string, CasualtyProfile> = {};
  for (const row of rows) {
    overrides[row.casualty_id] = row.profile;
  }
  return overrides;
}

export async function upsertCasualtyOverride(profile: CasualtyProfile): Promise<void> {
  await ensureSchema();
  await sql`
    INSERT INTO casualty_overrides (casualty_id, profile, updated_at)
    VALUES (${profile.id}, ${JSON.stringify(profile)}, now())
    ON CONFLICT (casualty_id) DO UPDATE SET profile = EXCLUDED.profile, updated_at = now()
  `;
}

export async function deleteCasualtyOverride(id: string): Promise<void> {
  await ensureSchema();
  await sql`DELETE FROM casualty_overrides WHERE casualty_id = ${id}`;
}
