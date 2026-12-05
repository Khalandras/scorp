"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

type Props = {
  welcomeKey: string;
  message: string;
  dismissLabel: string;
};

export function InviteWelcomeBanner({ welcomeKey, message, dismissLabel }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const welcome = searchParams.get("welcome");

  const dismiss = useCallback(() => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("welcome");
    const q = params.toString();
    router.replace(q ? `${pathname}?${q}` : pathname);
  }, [pathname, router, searchParams]);

  if (welcome !== welcomeKey) return null;

  return (
    <div
      className="mb-6 flex flex-col gap-3 rounded border border-emerald-900/50 bg-emerald-950/30 px-4 py-3 text-sm text-emerald-100 sm:flex-row sm:items-start sm:justify-between"
      role="status"
    >
      <p>{message}</p>
      <button type="button" className="scorp-btn-secondary shrink-0 text-xs" onClick={dismiss}>
        {dismissLabel}
      </button>
    </div>
  );
}