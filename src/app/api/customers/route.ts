import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { apiError, currentActor } from '@/server/http';
import { createCustomer } from '@/server/catalog';
import { requireRole } from '@/lib/auth';
export async function GET() { try { const actor = await currentActor(); requireRole(actor, ['OWNER', 'HR', 'MANAGER']); return NextResponse.json(await db.customer.findMany({ include: { contracts: true, orders: true }, orderBy: { createdAt: 'desc' } })); } catch (error) { return apiError(error); } }
export async function POST(request: NextRequest) { try { return NextResponse.json(await createCustomer(await currentActor(), await request.json()), { status: 201 }); } catch (error) { return apiError(error); } }
