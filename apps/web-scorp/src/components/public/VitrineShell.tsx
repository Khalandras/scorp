import { PublicFooter } from "@/components/public/PublicFooter";
import { PublicHeader } from "@/components/public/PublicHeader";
import { ScorpThreeWarmup } from "@/components/public/three/ScorpThreeWarmup";
import { VitrineIntroProvider } from "@/components/public/VitrineIntroProvider";
import { VitrineIntroShell } from "@/components/public/VitrineIntroShell";
import { VitrineMotionProvider } from "@/components/motion/VitrineMotionPrimitives";
import { VitrinePoleStatusBar } from "@/components/public/VitrinePoleStatusBar";

export function VitrineShell({ children }: { children: React.ReactNode }) {
  return (
    <VitrineIntroProvider>
      <VitrineMotionProvider>
      <ScorpThreeWarmup />
      <VitrineIntroShell>
        <PublicHeader />
        <VitrinePoleStatusBar />
        <main className="flex-1">{children}</main>
        <PublicFooter />
      </VitrineIntroShell>
      </VitrineMotionProvider>
    </VitrineIntroProvider>
  );
}
