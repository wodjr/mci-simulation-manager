import { NextResponse } from 'next/server';
import { clearSimulations, insertSimulation, listSimulations } from '@/lib/db';
import { validateSimulationData } from '@/lib/validation';
import type { SimulationData, SimulationHistoryEntry } from '@/types/project';

export const dynamic = 'force-dynamic';

function generateId() {
  return crypto.randomUUID();
}

export async function GET() {
  const entries = await listSimulations();
  return NextResponse.json(entries);
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as
    | { data?: SimulationData; id?: string; savedAt?: string; updatedAt?: string }
    | null;

  if (!body?.data) {
    return NextResponse.json({ error: 'Missing simulation data.' }, { status: 400 });
  }

  const validationErrors = validateSimulationData(body.data);
  if (Object.keys(validationErrors).length > 0) {
    return NextResponse.json({ error: 'Invalid simulation data.', validationErrors }, { status: 400 });
  }

  const entry: SimulationHistoryEntry = {
    id: body.id || generateId(),
    savedAt: body.savedAt || new Date().toISOString(),
    updatedAt: body.updatedAt,
    data: body.data
  };

  const saved = await insertSimulation(entry);
  return NextResponse.json(saved, { status: 201 });
}

export async function DELETE() {
  await clearSimulations();
  return NextResponse.json({ status: 'ok' });
}
