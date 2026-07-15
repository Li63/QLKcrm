import { NextResponse } from 'next/server';
import { apiError, currentActor } from '@/server/http';
import { approveTechnicalAllocation } from '@/server/workflows';
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try { const { id } = await params; return NextResponse.json(await approveTechnicalAllocation(await currentActor(), id)); }
  catch (error) { return apiError(error); }
}
