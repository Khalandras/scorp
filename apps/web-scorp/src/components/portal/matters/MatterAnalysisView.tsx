import { SuggestedReferenceLinks } from "@/components/portal/SuggestedReferenceLinks";

export function MatterAnalysisView({
  structured,
  legalCorpusKey,
}: {
  structured: object;
  legalCorpusKey: string;
}) {
  const data = structured as {
    checklist?: { label: string; status: string; detail: string }[];
    defenseAngles?: string[];
    suggestedReferences?: string[];
  };
  return (
    <>
      {data.suggestedReferences?.length ? (
        <SuggestedReferenceLinks labels={data.suggestedReferences} legalCorpusKey={legalCorpusKey} />
      ) : null}
      <ul className="list-disc pl-5">
        {data.checklist?.map((c) => (
          <li key={c.label}>
            <strong>{c.label}</strong> ({c.status}) : {c.detail}
          </li>
        ))}
      </ul>
      <div>
        <p className="font-medium text-white">Pistes de défense</p>
        <ul className="list-disc pl-5">
          {data.defenseAngles?.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      </div>
    </>
  );
}