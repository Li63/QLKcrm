import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { z } from 'zod';
import { db } from '@/lib/db';
import { verifyPassword } from '@/lib/password';

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: 'jwt' },
  pages: { signIn: '/login' },
  providers: [
    Credentials({
      name: '账号密码',
      credentials: { email: { label: '邮箱', type: 'email' }, password: { label: '密码', type: 'password' } },
      async authorize(credentials) {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const user = await db.user.findUnique({ where: { email: parsed.data.email } });
        if (!user?.active || !(await verifyPassword(parsed.data.password, user.passwordHash))) return null;

        return { id: user.id, name: user.name, email: user.email, role: user.role, departmentId: user.departmentId };
      }
    })
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        const appUser = user as typeof user & { role?: string; departmentId?: string | null };
        token.role = appUser.role;
        token.departmentId = appUser.departmentId;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        if (token.sub) (session.user as typeof session.user & { id?: string; role?: string; departmentId?: string | null }).id = token.sub;
        (session.user as typeof session.user & { id?: string; role?: string; departmentId?: string | null }).role = token.role as string | undefined;
        (session.user as typeof session.user & { id?: string; role?: string; departmentId?: string | null }).departmentId = token.departmentId as string | null | undefined;
      }
      return session;
    }
  }
});
