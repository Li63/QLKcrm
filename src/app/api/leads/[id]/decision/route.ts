import { NextRequest, NextResponse } from 'next/server';
import { currentActor, apiError } from '@/server/http';
import { decideInvalidation } from '@/server/leads';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const actor = await currentActor(); const { decision, reason } = await request.json(); const { id } = await params;
    if (decision !== 'VALID' && decision !== 'INVALID') throw new Error('INVALID_DECISION');
    return NextResponse.json(await decideInvalidation(actor, id, decision, reason));
  } catch (error) { return apiError(error); }
}
