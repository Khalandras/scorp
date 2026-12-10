import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { SiteRole, scorpDb } from "@khalandras/db-scorp";
import { authConfig } from "@/auth.config";
import { discordBootstrapForId } from "@/lib/scorp-discord-ids";
import { isScorpAuthRedirect } from "@/lib/scorp-auth-redirect";
import { scorpAuthBaseUrl } from "@/lib/scorp-auth-base-url";
import { authenticateCredentials } from "@/lib/portal/authenticate-credentials";
import { clearDiscordLinkCookie, readDiscordLinkUserId } from "@/lib/portal/discord-link-cookie";

const authBaseUrl = scorpAuthBaseUrl();

async function loadUserForDiscord(discordId: string) {
  let user = await scorpDb.user.findUnique({
    where: { discordId },
    include: { profile: true },
  });
  if (user) return user;

  const boot = discordBootstrapForId(discordId);
  try {
    user = await scorpDb.user.upsert({
      where: { discordId },
      create: {
        discordId,
        discordUsername: discordId,
        ...boot,
      },
      update: {},
      include: { profile: true },
    });
  } catch (err) {
    console.error("[auth] loadUserForDiscord:", err);
  }
  return user;
}

function discordProfileFields(profile: unknown) {
  const p = profile as {
    global_name?: string | null;
    username?: string | null;
    image_url?: string | null;
  } | null;
  const name = p?.global_name?.trim() || p?.username?.trim() || null;
  const picture = p?.image_url ?? null;
  return { name, picture };
}

function applyUserToToken(
  token: Record<string, unknown>,
  user: {
    id: string;
    siteRole: SiteRole;
    ledgerAccess: boolean;
    isBanned: boolean;
    khandralasModerator: boolean;
    isCeo: boolean;
    profile: { displayName: string | null } | null;
  },
  discord?: { name: string | null; picture: string | null },
) {
  token.sub = user.id;
  token.siteRole = user.siteRole;
  token.ledgerAccess = user.ledgerAccess;
  token.isBanned = user.isBanned;
  token.isMod = user.khandralasModerator || user.isCeo;
  token.displayName = user.profile?.displayName ?? discord?.name ?? null;
  if (discord?.name) token.name = discord.name;
  if (discord?.picture) token.picture = discord.picture;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    ...authConfig.providers,
    Credentials({
      id: "credentials",
      name: "Identifiants",
      credentials: {
        loginUsername: { label: "Identifiant", type: "text" },
        password: { label: "Mot de passe", type: "password" },
      },
      async authorize(credentials) {
        const loginUsername = String(credentials?.loginUsername ?? "");
        const password = String(credentials?.password ?? "");
        if (!loginUsername || !password) return null;
        const user = await authenticateCredentials(loginUsername, password);
        if (!user) return null;
        return { id: user.id, name: user.displayName };
      },
    }),
  ],
  events: {
    async signIn({ account }) {
      if (account?.provider === "discord") {
        console.info("[auth] discord signIn", account.providerAccountId);
      }
    },
  },
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ account, profile }) {
      if (account?.provider === "credentials") return true;
      if (account?.provider !== "discord" || !account.providerAccountId) return false;

      const discordId = account.providerAccountId;
      const discordUsername =
        (profile as { username?: string })?.username ?? account.providerAccountId;

      const linkUserId = await readDiscordLinkUserId();
      if (linkUserId) {
        try {
          const taken = await scorpDb.user.findUnique({ where: { discordId } });
          if (taken && taken.id !== linkUserId) return false;

          const target = await scorpDb.user.findUnique({ where: { id: linkUserId } });
          if (!target || target.isBanned) return false;

          await scorpDb.user.update({
            where: { id: linkUserId },
            data: {
              discordId,
              discordUsername,
            },
          });
          await clearDiscordLinkCookie();
        } catch (err) {
          console.error("[auth] discord link:", err);
          return false;
        }
        return true;
      }

      const boot = discordBootstrapForId(discordId);
      try {
        await scorpDb.user.upsert({
          where: { discordId },
          create: {
            discordId,
            discordUsername,
            ...boot,
          },
          update: {
            discordUsername,
            ...(boot.isCeo || boot.siteRole === SiteRole.MANAGER ? boot : {}),
          },
        });
      } catch (err) {
        console.error("[auth] signIn upsert:", err);
        return false;
      }

      return true;
    },
    async jwt({ token, account, profile }) {
      const discord = account?.provider === "discord" ? discordProfileFields(profile) : null;

      if (account?.provider === "discord" && account.providerAccountId) {
        const user = await loadUserForDiscord(account.providerAccountId);
        if (user) {
          applyUserToToken(token as Record<string, unknown>, user, discord ?? undefined);
          const avatar = user.profile?.avatarUrl?.trim();
          if (avatar?.startsWith("https://") || avatar?.startsWith("/api/")) {
            (token as Record<string, unknown>).picture = avatar;
          }
        } else {
          console.error("[auth] jwt: utilisateur absent après Discord", account.providerAccountId);
          delete (token as Record<string, unknown>).sub;
        }
      } else if (account?.provider === "credentials" && token.sub) {
        const userId = token.sub as string;
        const { healVisitorOrgPortalAccess } = await import("@/lib/portal/sync-org-portal-access");
        await healVisitorOrgPortalAccess(userId);
        const user = await scorpDb.user.findUnique({
          where: { id: userId },
          include: { profile: true },
        });
        if (user) {
          applyUserToToken(token as Record<string, unknown>, user);
        } else {
          delete (token as Record<string, unknown>).sub;
        }
      } else if (token.sub) {
        const userId = token.sub as string;
        const { healVisitorOrgPortalAccess } = await import("@/lib/portal/sync-org-portal-access");
        await healVisitorOrgPortalAccess(userId);
        const user = await scorpDb.user.findUnique({
          where: { id: userId },
          include: { profile: true },
        });
        if (user) {
          applyUserToToken(token as Record<string, unknown>, user, discord ?? undefined);
          const avatar = user.profile?.avatarUrl?.trim();
          if (avatar?.startsWith("https://") || avatar?.startsWith("/api/")) {
            (token as Record<string, unknown>).picture = avatar;
          }
        } else {
          console.error("[auth] jwt: user introuvable pour sub", token.sub);
          delete (token as Record<string, unknown>).sub;
        }
      }

      if (!token.sub && account?.provider === "discord") {
        console.error("[auth] jwt: token sans sub après callback Discord");
      }
      return token;
    },
    redirect({ url, baseUrl }) {
      return isScorpAuthRedirect(url, baseUrl || authBaseUrl);
    },
  },
});

export type ScorpSession = Pick<
  import("next-auth").Session,
  "siteRole" | "ledgerAccess" | "isBanned" | "isMod" | "displayName"
>;

declare module "next-auth" {
  interface Session {
    user: { id: string; name?: string | null; email?: string | null; image?: string | null };
    siteRole: SiteRole;
    ledgerAccess: boolean;
    isBanned: boolean;
    isMod: boolean;
    displayName: string | null;
  }
}