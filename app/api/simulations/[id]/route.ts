import { NextResponse } from 'next/server';
import { deleteSimulation, getSimulation, updateSimulation } from '@/lib/db';
import { validateSimulationData } from '@/lib/validation';
import type { SimulationData } from '@/types/project';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const entry = await getSimulation(params.id);
  if (!entry) {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  }
  return NextResponse.json(entry);
}

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const body = (await request.json().catch(() => null)) as { data?: SimulationData } | null;
  if (!body?.data) {
    return NextResponse.json({ error: 'Missing simulation data.' }, { status: 400 });
  }

  const validationErrors = validateSimulationData(body.data);
  if (Object.keys(validationErrors).length > 0) {
    return NextResponse.json({ error: 'Invalid simulation data.', validationErrors }, { status: 400 });
  }

  const updated = await updateSimulation(params.id, body.data);
  if (!updated) {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  }
  return NextResponse.json(updated);
}

export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  await deleteSimulation(params.id);
  return NextResponse.json({ status: 'ok' });
}
