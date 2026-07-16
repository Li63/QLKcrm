import { NextRequest, NextResponse } from 'next/server';
import { currentActor, apiError } from '@/server/http';
import { syncRenewalTasks } from '@/server/customer-management';

export async function POST(request: NextRequest) { try { const body = await request.json().catch(() => ({})); return NextResponse.json(await syncRenewalTasks(await currentActor(), Number(body.days) || 90)); } catch (error) { return apiError(error); } }
