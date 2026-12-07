"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition, type ComponentProps, type ReactNode, useEffect } from "react";
import { emitPortalNavEnd, emitPortalNavStart } from "@/components/portal/PortalRouteProgressBar";

type Props = Omit<ComponentProps<typeof Link>, "onClick"> & {
  children: ReactNode;
};

export function PortalTransitionLink({ href, className, children, prefetch, ...rest }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (pending) emitPortalNavStart();
    else emitPortalNavEnd();
  }, [pending]);
  const hrefStr =
    typeof href === "string"
      ? href
      : typeof href === "object" && href.pathname
        ? href.pathname
        : "/";

  return (
    <Link
      href={href}
      prefetch={prefetch}
      className={`${className ?? ""} ${pending ? "portal-link-pending opacity-75" : ""}`.trim()}
      onMouseEnter={() => router.prefetch(hrefStr)}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        startTransition(() => router.push(hrefStr));
      }}
      {...rest}
    >
      {children}
    </Link>
  );
}