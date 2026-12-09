import { InternalGateShell } from "@/components/public/InternalGateShell";

export default function GateLayout({ children }: { children: React.ReactNode }) {
  return <InternalGateShell>{children}</InternalGateShell>;
}