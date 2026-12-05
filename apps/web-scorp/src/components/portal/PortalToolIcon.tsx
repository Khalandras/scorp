import type { ReactNode } from "react";

export type PortalToolKind = "code" | "matters" | "sentence" | "contracts" | "ledger" | "admin" | "account";

const paths: Record<PortalToolKind, ReactNode> = {
  code: (
    <>
      <path d="M8 18L2 12l6-6M16 6l6 6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M14 4l-4 16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
    </>
  ),
  matters: (
    <>
      <path d="M6 4h12v16H6z" stroke="currentColor" strokeWidth="1.5" />
      <path d="M9 8h8M9 12h8M9 16h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </>
  ),
  sentence: (
    <>
      <path d="M4 20h16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M8 20V8l4-4 4 4v12" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </>
  ),
  contracts: (
    <>
      <path d="M7 4h10v16H7z" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10 8h7M10 12h7M10 16h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M9 4V2h6v2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </>
  ),
  ledger: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="1" stroke="currentColor" strokeWidth="1.5" />
      <path d="M9 8h6M9 12h6M9 16h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </>
  ),
  admin: (
    <>
      <circle cx="12" cy="8" r="3" stroke="currentColor" strokeWidth="1.5" />
      <path d="M6 20v-1a6 6 0 0 1 12 0v1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </>
  ),
  account: (
    <>
      <circle cx="12" cy="9" r="3.5" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M5 19c0-3.5 3-6 7-6s7 2.5 7 6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </>
  ),
};

export function PortalToolIcon({ kind, className = "" }: { kind: PortalToolKind; className?: string }) {
  return (
    <svg
      className={`shrink-0 text-[var(--scorp-gold)] ${className}`}
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
    >
      {paths[kind]}
    </svg>
  );
}
