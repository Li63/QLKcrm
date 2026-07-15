import { NextRequest, NextResponse } from 'next/server';
import { apiError, currentActor } from '@/server/http';
import { createOrder } from '@/server/catalog';
export async function POST(request: NextRequest) { try { return NextResponse.json(await createOrder(await currentActor(), await request.json()), { status: 201 }); } catch (error) { return apiError(error); } }
