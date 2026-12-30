import { pinMatterArticle } from "@/app/actions";

export function CodeArticlePinAction({
  matterId,
  legalArticleId,
}: {
  matterId: string;
  legalArticleId: string;
}) {
  return (
    <form action={pinMatterArticle.bind(null, matterId)} className="inline">
      <input type="hidden" name="legalArticleId" value={legalArticleId} />
      <input type="hidden" name="note" value="" />
      <button type="submit" className="scorp-btn-ghost px-3 py-1.5 text-xs">
        Épingler à l&apos;affaire
      </button>
    </form>
  );
}