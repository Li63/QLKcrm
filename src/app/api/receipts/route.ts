import { NextRequest, NextResponse } from 'next/server';
import { apiError, currentActor } from '@/server/http';
import { recordReceipt } from '@/server/financials';
export async function POST(request: NextRequest) {
  try { return NextResponse.json(await recordReceipt(await currentActor(), await request.json()), { status: 201 }); }
  catch (error) { return apiError(error); }
}
