import type { CSSProperties } from "react";

const linkStyle: CSSProperties = {
  color: "#c9a962",
  fontSize: "0.85rem",
  fontFamily: "system-ui, sans-serif",
  textDecoration: "underline",
  textUnderlineOffset: "3px",
};

type Props = {
  /** Texte du lien de secours (href toujours /portal). */
  label?: string;
};

/** Lien de secours visible sans CSS Tailwind (hydratation CEF bloquée). */
export function PortalCefPaintFallbackLink({
  label = "Écran figé ? Recharger le portail",
}: Props) {
  return (
    <p style={{ margin: "1.25rem 0 0" }}>
      <a href="/portal" style={linkStyle}>
        {label}
      </a>
    </p>
  );
}