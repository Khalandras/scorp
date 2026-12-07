import { VitrineLiveTelemetry } from "@/components/public/VitrineLiveTelemetry";

export function VitrineStatusBar() {
  return (
    <div className="scorp-status-bar w-full" aria-hidden>
      <VitrineLiveTelemetry />
    </div>
  );
}