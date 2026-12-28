import { facadePortalContracts } from "@/content/facade";

export function EmployerOrgIbanWarning({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <p className="rounded border border-amber-500/35 bg-amber-950/30 px-fib-3 py-fib-2 text-fib-sm text-amber-100/95">
      {facadePortalContracts.orgIbanMissingWarning}
    </p>
  );
}