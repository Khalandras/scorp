import { auth } from "@/auth";
import { scorpDb } from "@khalandras/db-scorp";
import { PublicHeaderChrome } from "@/components/public/PublicHeaderChrome";
import type { ScorpHeaderAccountProps } from "@/components/public/ScorpHeaderAccount";
import {
  PROFILE_HREF,
  resolveAvatarUrl,
  resolveDisplayName,
} from "@/lib/scorp-user-presentation";

export async function PublicHeader() {
  const session = await auth();
  let account: ScorpHeaderAccountProps | null = null;

  if (session?.user?.id) {
    const user = await scorpDb.user.findUnique({
      where: { id: session.user.id },
      include: { profile: true },
    });
    if (user) {
      account = {
        displayName: resolveDisplayName(user, session),
        imageUrl: resolveAvatarUrl(user, session),
        profileHref: PROFILE_HREF,
      };
    }
  }

  return <PublicHeaderChrome account={account} />;
}
