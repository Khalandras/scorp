import { PublicFooter } from "@/components/public/PublicFooter";
import { PublicHeader } from "@/components/public/PublicHeader";
import { ScorpThreeWarmup } from "@/components/public/three/ScorpThreeWarmup";
import { VitrineIntroProvider } from "@/components/public/VitrineIntroProvider";
import { VitrineIntroShell } from "@/components/public/VitrineIntroShell";

export function VitrineShell({ children }: { children: React.ReactNode }) {
  return (
    <VitrineIntroProvider>
      <ScorpThreeWarmup />
      <VitrineIntroShell>
        <PublicHeader />
        <main className="flex-1">{children}</main>
        <PublicFooter />
      </VitrineIntroShell>
    </VitrineIntroProvider>
  );
}
