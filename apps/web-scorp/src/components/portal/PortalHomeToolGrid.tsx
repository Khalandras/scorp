"use client";

import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { usePortalShellSkipMotion } from "@/components/portal/PortalShellMotionContext";
import { useScorpTabletViewport } from "@/lib/portal/use-scorp-tablet-viewport";

const MAX_STAGGER_MS = 400;
const STAGGER_STEP_MS = 55;

export function PortalHomeToolGrid({ children }: { children: ReactNode }) {
  const tablet = useScorpTabletViewport();
  const skipMotion = usePortalShellSkipMotion();
  const tabletUi = tablet || skipMotion;
  const gridClass = tabletUi
    ? "portal-home-tool-grid mt-fib-4 grid grid-cols-1 gap-fib-2 min-[768px]:grid-cols-2 min-w-0"
    : "portal-home-tool-grid mt-fib-4 grid min-w-0 grid-cols-1 gap-fib-3 min-[768px]:grid-cols-2 xl:grid-cols-3";

  let index = 0;
  const wrapped = Children.map(children, (child) => {
    if (!isValidElement(child)) return child;
    const delay = skipMotion ? 0 : Math.min(index * STAGGER_STEP_MS, MAX_STAGGER_MS);
    index += 1;
    const el = child as ReactElement<{ className?: string; style?: React.CSSProperties }>;
    const className = [el.props.className, skipMotion ? "" : "portal-home-stagger-item"]
      .filter(Boolean)
      .join(" ");
    return cloneElement(el, {
      className,
      style: {
        ...el.props.style,
        ...(skipMotion ? {} : { animationDelay: `${delay}ms` }),
      },
    });
  });

  return <div className={gridClass}>{wrapped}</div>;
}