import { facadeStatusBar } from "@/content/facade";

export function VitrineStatusBar() {
  return (
    <div className="scorp-status-bar w-full py-1.5 text-center uppercase" aria-hidden>
      {facadeStatusBar}
    </div>
  );
}
