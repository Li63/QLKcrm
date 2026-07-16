import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { currentActor, apiError } from '@/server/http';
import { requirePermission } from '@/lib/permissions';
import { readUpload } from '@/server/storage';
export const runtime = 'nodejs';
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) { try { const actor = await currentActor(); requirePermission(actor, 'attachment'); const { id } = await params; const attachment = await db.attachment.findUnique({ where: { id } }); if (!attachment) throw new Error('ATTACHMENT_NOT_FOUND'); const file = await readUpload(attachment.storageKey); return new NextResponse(file, { headers: { 'Content-Type': attachment.mimeType, 'Content-Disposition': `attachment; filename="${attachment.fileName}"` } }); } catch (error) { return apiError(error); } }
