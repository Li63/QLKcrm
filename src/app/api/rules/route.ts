import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { apiError, currentActor } from '@/server/http';
import { createRule } from '@/server/rules';
import { requireRole } from '@/lib/auth';

export async function GET() {
  try { const actor = await currentActor(); requireRole(actor, ['OWNER', 'HR', 'MANAGER']); return NextResponse.json(await db.commissionRuleVersion.findMany({ orderBy: [{ name: 'asc' }, { version: 'desc' }] })); }
  catch (error) { return apiError(error); }
}
export async function POST(request: NextRequest) {
  try { return NextResponse.json(await createRule(await currentActor(), await request.json()), { status: 201 }); }
  catch (error) { return apiError(error); }
}
