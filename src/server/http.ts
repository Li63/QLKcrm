import { auth } from '@/auth';
import { db } from '@/lib/db';
import { roles, type Actor, type Role } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function currentActor(): Promise<Actor> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) throw new Error('UNAUTHENTICATED');
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !user.active || !roles.includes(user.role as Role)) throw new Error('UNAUTHENTICATED');
  return { id: user.id, role: user.role as Role, departmentId: user.departmentId };
}

export function apiError(error: unknown) {
  const code = error instanceof Error ? error.message : 'INTERNAL_ERROR';
  const status = code === 'UNAUTHENTICATED' ? 401 : code === 'FORBIDDEN' ? 403 : code.endsWith('_NOT_FOUND') ? 404 : 400;
  return NextResponse.json({ error: code }, { status });
}
