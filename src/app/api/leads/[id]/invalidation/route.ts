import { NextRequest, NextResponse } from 'next/server';
import { currentActor, apiError } from '@/server/http';
import { submitInvalidation } from '@/server/leads';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const actor = await currentActor(); const body = await request.json(); const { id } = await params;
    return NextResponse.json(await submitInvalidation(actor, id, body));
  } catch (error) { return apiError(error); }
}
