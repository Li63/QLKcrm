import { NextResponse } from 'next/server';
import { apiError, currentActor } from '@/server/http';
import { confirmTechnicalAllocation } from '@/server/workflows';
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try { const { id } = await params; await confirmTechnicalAllocation(await currentActor(), id); return NextResponse.json({ ok: true }); }
  catch (error) { return apiError(error); }
}
