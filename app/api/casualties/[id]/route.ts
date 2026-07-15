import { NextResponse } from 'next/server';
import { deleteCasualtyOverride, upsertCasualtyOverride } from '@/lib/db';
import type { CasualtyProfile } from '@/types/project';

export const dynamic = 'force-dynamic';

const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const MAX_MODEL_BYTES = 5 * 1024 * 1024;

function dataUrlByteSize(dataUrl: string): number {
  const commaIndex = dataUrl.indexOf(',');
  if (commaIndex === -1) return 0;
  const base64 = dataUrl.slice(commaIndex + 1);
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const body = (await request.json().catch(() => null)) as CasualtyProfile | null;
  if (!body || body.id !== params.id) {
    return NextResponse.json({ error: 'Invalid casualty profile.' }, { status: 400 });
  }

  if (body.imageUrl?.startsWith('data:') && dataUrlByteSize(body.imageUrl) > MAX_IMAGE_BYTES) {
    return NextResponse.json({ error: 'Image is too large (max 3MB).' }, { status: 413 });
  }
  if (body.modelDataUrl?.startsWith('data:') && dataUrlByteSize(body.modelDataUrl) > MAX_MODEL_BYTES) {
    return NextResponse.json({ error: '3D model file is too large (max 5MB).' }, { status: 413 });
  }

  await upsertCasualtyOverride(body);
  return NextResponse.json({ status: 'ok' });
}

export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  await deleteCasualtyOverride(params.id);
  return NextResponse.json({ status: 'ok' });
}
