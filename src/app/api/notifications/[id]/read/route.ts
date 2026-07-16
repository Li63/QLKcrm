import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { currentActor, apiError } from '@/server/http';
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) { try { const actor = await currentActor(); const { id } = await params; const notification = await db.notification.updateMany({ where: { id, userId: actor.id, readAt: null }, data: { readAt: new Date() } }); if (!notification.count) throw new Error('NOTIFICATION_NOT_FOUND'); return NextResponse.json({ ok: true }); } catch (error) { return apiError(error); } }
