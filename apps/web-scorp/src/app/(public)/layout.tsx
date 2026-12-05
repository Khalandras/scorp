import { VitrineShell } from "@/components/public/VitrineShell";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <VitrineShell>{children}</VitrineShell>;
}
