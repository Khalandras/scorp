import { VitrineShell } from "@/components/public/VitrineShell";

export default function ClientAreaLayout({ children }: { children: React.ReactNode }) {
  return <VitrineShell>{children}</VitrineShell>;
}
