import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { currentActor, apiError } from '@/server/http';
import { requirePermission } from '@/lib/permissions';
import { createCustomerContact } from '@/server/customer-management';

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { const actor = await currentActor(); requirePermission(actor, 'customer'); const { id } = await params; return NextResponse.json(await db.customerContact.findMany({ where: { customerId: id }, orderBy: [{ isPrimary: 'desc' }, { createdAt: 'desc' }] })); } catch (error) { return apiError(error); }
}
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { const { id } = await params; return NextResponse.json(await createCustomerContact(await currentActor(), { ...await request.json(), customerId: id }), { status: 201 }); } catch (error) { return apiError(error); }
}
