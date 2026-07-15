import { NextRequest, NextResponse } from 'next/server';
import { currentActor, apiError } from '@/server/http';
import { appealInvalidation } from '@/server/leads';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const actor = await currentActor(); const { content } = await request.json(); const { id } = await params;
    return NextResponse.json(await appealInvalidation(actor, id, content), { status: 201 });
  } catch (error) { return apiError(error); }
}
