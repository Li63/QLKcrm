import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { currentActor, apiError } from '@/server/http';
import { requirePermission } from '@/lib/permissions';
export async function GET() { try { const actor = await currentActor(); requirePermission(actor, 'notification'); return NextResponse.json(await db.notification.findMany({ where: { userId: actor.id }, orderBy: { createdAt: 'desc' }, take: 100 })); } catch (error) { return apiError(error); } }
