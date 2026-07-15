import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { currentActor, apiError } from '@/server/http';
import { createLead } from '@/server/leads';

export async function GET() {
  try {
    const actor = await currentActor();
    const employee = ['SALES', 'OPERATIONS', 'TECH'].includes(actor.role);
    const leads = await db.lead.findMany({ where: employee ? { OR: [{ operationsId: actor.id }, { salesOwnerId: actor.id }] } : undefined, include: { operationsOwner: { select: { name: true } }, salesOwner: { select: { name: true } }, invalidation: { include: { appeals: true } }, touches: true }, orderBy: { createdAt: 'desc' } });
    return NextResponse.json(leads);
  } catch (error) { return apiError(error); }
}

export async function POST(request: NextRequest) {
  try {
    const actor = await currentActor();
    const body = await request.json();
    return NextResponse.json(await createLead(actor, body), { status: 201 });
  } catch (error) { return apiError(error); }
}
