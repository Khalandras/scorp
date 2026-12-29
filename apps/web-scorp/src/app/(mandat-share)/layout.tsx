import "@/styles/mandat-public-preview.css";
import { brand } from "@/content/brand";
import Link from "next/link";

export default function MandatShareLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mandat-public-preview">
      <div className="mandat-public-preview__inner">{children}</div>
      <footer className="mandat-public-preview__inner mandat-public-preview__footer border-t border-[var(--scorp-border)] pt-4">
        {brand.shortName} · lecture seule · San Andreas
        {" · "}
        <Link href="/cabinet" className="scorp-link text-[inherit] underline-offset-2">
          Cabinet
        </Link>
      </footer>
    </div>
  );
}