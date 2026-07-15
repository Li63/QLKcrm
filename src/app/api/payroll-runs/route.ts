import { NextRequest, NextResponse } from 'next/server';
import { apiError, currentActor } from '@/server/http';
import { createPayrollRun } from '@/server/payroll-runs';
export async function POST(request: NextRequest) {
  try { const { month } = await request.json(); return NextResponse.json(await createPayrollRun(await currentActor(), month), { status: 201 }); }
  catch (error) { return apiError(error); }
}
