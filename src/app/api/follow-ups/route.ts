import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { currentActor, apiError } from '@/server/http';
import { requirePermission } from '@/lib/permissions';
import { createFollowUp } from '@/server/customer-management';

export async function GET() {
  try { const actor = await currentActor(); requirePermission(actor, 'customer'); return NextResponse.json(await db.followUp.findMany({ where: actor.role === 'SALES' ? { ownerId: actor.id } : undefined, include: { customer: { select: { name: true } }, lead: { select: { name: true, companyName: true } } }, orderBy: { nextAt: 'asc' }, take: 100 })); } catch (error) { return apiError(error); }
}
export async function POST(request: NextRequest) { try { return NextResponse.json(await createFollowUp(await currentActor(), await request.json()), { status: 201 }); } catch (error) { return apiError(error); } }
