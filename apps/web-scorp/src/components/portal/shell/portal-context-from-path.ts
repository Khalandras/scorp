export function portalContextFromPathname(pathname: string): { sector: string; trail: string[] } {
  if (pathname === "/portal" || pathname === "/portal/") {
    return { sector: "Accueil", trail: ["Cabinet", "Accueil"] };
  }
  if (pathname.startsWith("/portal/compte")) {
    return { sector: "Mon compte", trail: ["Cabinet", "Mon compte"] };
  }
  if (pathname === "/portal/code/ask") {
    return { sector: "Question", trail: ["Cabinet", "Question"] };
  }
  if (pathname.startsWith("/portal/code/article/")) {
    return { sector: "Article", trail: ["Cabinet", "Article"] };
  }
  if (pathname === "/portal/code" || pathname.startsWith("/portal/code?")) {
    return { sector: "Bibliothèque", trail: ["Cabinet", "Bibliothèque"] };
  }
  if (pathname.startsWith("/portal/code")) {
    return { sector: "Bibliothèque", trail: ["Cabinet", "Bibliothèque"] };
  }
  if (pathname.startsWith("/portal/matters")) {
    return { sector: "Affaires", trail: ["Cabinet", "Affaires"] };
  }
  if (pathname.startsWith("/portal/tools/contracts")) {
    return { sector: "Mandats clients", trail: ["Cabinet", "Mandats clients"] };
  }
  if (pathname.startsWith("/portal/conventions")) {
    return { sector: "Conventions B2B", trail: ["Cabinet", "Conventions"] };
  }
  if (pathname.startsWith("/portal/inbox")) {
    return { sector: "Boîte de réception", trail: ["Cabinet", "Échanges"] };
  }
  if (pathname.startsWith("/portal/tools/sentence")) {
    return { sector: "Calculateur de peine", trail: ["Cabinet", "Peine"] };
  }
  if (pathname.startsWith("/portal/actes")) {
    return { sector: "Mes actes", trail: ["Espace client", "Actes"] };
  }
  if (pathname.startsWith("/portal/tools/legal-acts")) {
    return { sector: "Atelier d'actes", trail: ["Cabinet", "Actes"] };
  }
  if (pathname.startsWith("/portal/tools/engagements")) {
    return { sector: "Mandats cabinet", trail: ["Cabinet", "Mandats"] };
  }
  if (pathname.startsWith("/portal/tools/commis-bordereau")) {
    return { sector: "Bordereau commis", trail: ["Cabinet", "Bordereau"] };
  }
  if (pathname.startsWith("/admin/documents")) {
    return { sector: "Documents", trail: ["Cabinet", "Documents"] };
  }
  if (pathname.startsWith("/admin")) {
    return { sector: "Administration", trail: ["Cabinet", "Administration"] };
  }
  return { sector: "Portail", trail: ["Cabinet"] };
}