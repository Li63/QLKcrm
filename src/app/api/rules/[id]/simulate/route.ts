import { NextRequest, NextResponse } from 'next/server';
import { apiError, currentActor } from '@/server/http';
import { simulateStoredRule } from '@/server/rules';
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { const { id } = await params; const { samples = [] } = await request.json(); return NextResponse.json(await simulateStoredRule(await currentActor(), id, samples)); }
  catch (error) { return apiError(error); }
}
