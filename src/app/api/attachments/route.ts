import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { currentActor, apiError } from '@/server/http';
import { requirePermission } from '@/lib/permissions';
import { saveUpload } from '@/server/storage';
import { writeAudit } from '@/server/audit';
export const runtime = 'nodejs';
export async function POST(request: NextRequest) { try { const actor = await currentActor(); requirePermission(actor, 'attachment'); const form = await request.formData(); const file = form.get('file'); const targetType = String(form.get('targetType') || ''); const targetId = String(form.get('targetId') || ''); if (!(file instanceof File) || !targetType || !targetId) throw new Error('ATTACHMENT_FIELDS_INVALID'); const stored = await saveUpload(file); const attachment = await db.attachment.create({ data: { ...stored, targetType, targetId, uploadedById: actor.id } }); await writeAudit({ actorId: actor.id, targetType: 'ATTACHMENT', targetId: attachment.id, action: 'UPLOAD', after: attachment }); return NextResponse.json(attachment, { status: 201 }); } catch (error) { return apiError(error); } }
