import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { currentActor, apiError } from '@/server/http';
import { requirePermission } from '@/lib/permissions';
import { writeAudit } from '@/server/audit';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const actor = await currentActor(); requirePermission(actor, 'governance');
    const body = await request.json(); if (!['APPROVED', 'REJECTED'].includes(body.status)) throw new Error('APPROVAL_STATUS_INVALID');
    const { id } = await params; const approval = await db.approval.update({ where: { id }, data: { status: body.status, actorId: actor.id, comment: String(body.comment || '').trim() || null } });
    await writeAudit({ actorId: actor.id, targetType: 'APPROVAL', targetId: id, action: body.status, after: approval });
    return NextResponse.json(approval);
  } catch (error) { return apiError(error); }
}
