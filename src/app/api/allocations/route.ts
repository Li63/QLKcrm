import { NextRequest, NextResponse } from 'next/server';
import { apiError, currentActor } from '@/server/http';
import { createTechnicalAllocation } from '@/server/workflows';
export async function POST(request: NextRequest) {
  try { return NextResponse.json(await createTechnicalAllocation(await currentActor(), await request.json()), { status: 201 }); }
  catch (error) { return apiError(error); }
}
