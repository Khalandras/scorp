import { redirect } from "next/navigation";

export default async function LegacyPenalArticleRedirect({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ pinMatter?: string }>;
}) {
  const { slug } = await params;
  const { pinMatter } = await searchParams;
  const qs = pinMatter ? `?pinMatter=${encodeURIComponent(pinMatter)}` : "";
  redirect(`/portal/code/article/${slug}${qs}`);
}
