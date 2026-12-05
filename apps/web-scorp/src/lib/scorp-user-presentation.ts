import type { User, UserProfile } from "@khalandras/db-scorp";
import type { Session } from "next-auth";

type UserWithProfile = User & { profile: UserProfile | null };

type SessionLike = Pick<Session, "user"> & {
  displayName?: string | null;
};

export function resolveDisplayName(user: UserWithProfile, session: SessionLike): string {
  return (
    user.profile?.displayName?.trim() ||
    session.displayName?.trim() ||
    session.user?.name?.trim() ||
    user.discordUsername?.trim() ||
    "Mon compte"
  );
}

/** URL utilisable par next/image (HTTPS ou route média interne). */
export function resolveAvatarUrl(
  user: UserWithProfile,
  session: SessionLike,
): string | null {
  const custom = user.profile?.avatarUrl?.trim();
  if (custom) {
    if (
      custom.startsWith("https://") ||
      custom.startsWith("/api/scorp/media/") ||
      custom.startsWith("/api/kingston/media/") ||
      custom.startsWith("/api/seocorp/media/")
    ) {
      return custom;
    }
  }
  return session.user?.image ?? null;
}

export const PROFILE_HREF = "/portal/compte";
