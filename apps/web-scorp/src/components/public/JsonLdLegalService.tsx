import { brand } from "@/content/brand";

const siteUrl = process.env.PUBLIC_SITE_URL ?? brand.siteUrl;

export function JsonLdLegalService() {
  const payload = {
    "@context": "https://schema.org",
    "@type": "LegalService",
    name: brand.shortName,
    alternateName: brand.legalName,
    description: brand.publicMetaDescription,
    url: siteUrl,
    areaServed: {
      "@type": "AdministrativeArea",
      name: "Los Santos, San Andreas",
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      areaServed: "Los Santos",
      availableLanguage: ["French", "English"],
      url: `${siteUrl}/contact`,
    },
    founder: [
      {
        "@type": "Person",
        name: "Zachary Sinclair",
        jobTitle: "Avocat · CEO",
      },
      {
        "@type": "Person",
        name: "Lazarus Sinclair",
        jobTitle: "Avocat · Associé",
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(payload) }}
    />
  );
}