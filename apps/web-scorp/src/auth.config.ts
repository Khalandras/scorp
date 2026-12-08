import type { NextAuthConfig } from "next-auth";
import Discord from "next-auth/providers/discord";
import { SiteRole } from "@khalandras/db-scorp";
import { scorpAuthCookies } from "@/lib/scorp-auth-cookies";

/** Config partagée (middleware Edge + auth serveur). Pas de Prisma ici. */
export const authConfig = {
  basePath: "/api/auth",
  secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
  // AUTH_URL fixe en prod scorp : ne pas déduire l’hôte du proxy (redirect Discord incorrect).
  trustHost:
    !process.env.AUTH_URL?.trim() &&
    (process.env.AUTH_TRUST_HOST === "true" || process.env.NODE_ENV === "production"),
  ...(process.env.NODE_ENV === "production" ? { cookies: scorpAuthCookies() } : {}),
  session: { strategy: "jwt" as const, maxAge: 30 * 24 * 60 * 60 },
  pages: { signIn: "/login" },
  providers: [
    ...(process.env.DISCORD_CLIENT_ID && process.env.DISCORD_CLIENT_SECRET
      ? [
          Discord({
            clientId: process.env.DISCORD_CLIENT_ID,
            clientSecret: process.env.DISCORD_CLIENT_SECRET,
            issuer: "https://discord.com",
          }),
        ]
      : []),
  ],
  callbacks: {
    async session({ session, token }) {
      if (!token.sub) {
        return session;
      }
      session.user = session.user ?? { id: token.sub, name: null, email: null, image: null };
      session.user.id = token.sub;
      session.user.name = (token.name as string | null) ?? session.user.name ?? null;
      session.user.image = (token.picture as string | null) ?? session.user.image ?? null;
      session.siteRole = (token.siteRole as SiteRole) ?? SiteRole.VISITOR;
      session.ledgerAccess = Boolean(token.ledgerAccess);
      session.isBanned = Boolean(token.isBanned);
      session.isMod = Boolean(token.isMod);
      session.displayName =
        (token.displayName as string | null) ?? session.user.name ?? null;
      return session;
    },
  },
} satisfies NextAuthConfig;
