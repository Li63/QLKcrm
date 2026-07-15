import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { apiError, currentActor } from '@/server/http';
import { createUser } from '@/server/catalog';
import { requireRole } from '@/lib/auth';
export async function GET() { try { const actor = await currentActor(); requireRole(actor, ['OWNER', 'HR']); return NextResponse.json(await db.user.findMany({ select: { id: true, name: true, email: true, role: true, active: true }, orderBy: { createdAt: 'asc' } })); } catch (error) { return apiError(error); } }
export async function POST(request: NextRequest) { try { return NextResponse.json(await createUser(await currentActor(), await request.json()), { status: 201 }); } catch (error) { return apiError(error); } }
