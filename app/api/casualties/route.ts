import { NextResponse } from 'next/server';
import { listCasualtyOverrides } from '@/lib/db';
import { mergeCasualtyProfiles } from '@/lib/casualties';

export const dynamic = 'force-dynamic';

export async function GET() {
  const overrides = await listCasualtyOverrides();
  return NextResponse.json(mergeCasualtyProfiles(overrides));
}
