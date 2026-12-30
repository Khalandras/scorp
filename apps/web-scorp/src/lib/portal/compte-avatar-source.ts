import type { User, UserProfile } from "@khalandras/db-scorp";
import type { Session } from "next-auth";

type UserWithProfile = User & { profile: UserProfile | null };

export type CompteAvatarSourceLabel = "Discord" | "Fichier" | "URL";

export function resolveAvatarSourceLabel(
  user: UserWithProfile,
  session: Pick<Session, "user">,
): CompteAvatarSourceLabel | null {
  const custom = user.profile?.avatarUrl?.trim();
  if (custom?.startsWith("/api/scorp/media/")) return "Fichier";
  if (custom?.startsWith("https://")) return "URL";
  if (session.user?.image?.trim() || user.discordId) return "Discord";
  return null;
}