import { escapeHtml } from "@/lib/contracts/contract-signature-html";

export type ProcedureActParams = Record<string, unknown> & {
  modules?: Record<string, boolean>;
  sequences?: {
    label: string;
    entries?: { time?: string; place?: string; fact?: string; tag?: string }[];
  }[];
  witnesses?: { name?: string; role?: string }[];
  attachmentTodos?: string[];
  denials?: string[];
  denyAllFacts?: boolean;
  recognizedFacts?: string;
  abuseFlags?: Record<string, boolean>;
  numberedRequests?: { text?: string }[];
  demands?: { enabled?: boolean; wording?: string }[];
  grievances?: { enabled?: boolean; text?: string }[];
  incidentRubrics?: { enabled?: boolean; key?: string; detail?: string }[];
  pgMode?: string;
  timeCertification?: string;
  deadlineHours?: string;
  introNote?: string;
  witnessName?: string;
  witnessLink?: string;
  witnessNarrative?: string;
  linkedChronologieActId?: string;
  matterNumber?: string;
  matterTitle?: string;
  clientDisplayName?: string;
  attorneyName?: string;
  legalCorpusKey?: string;
};

function esc(s: unknown): string {
  return escapeHtml(String(s ?? ""));
}

function listItems(items: string[] | undefined, empty = "—"): string {
  if (!items?.length) return `<p class="muted">${empty}</p>`;
  return `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`;
}

function abuseParagraphs(flags: Record<string, boolean> | undefined): string {
  const map: Record<string, string> = {
    retention_no_judge: "Rétention prolongée sans autorisation du juge.",
    interrogation_no_counsel: "Interrogatoire tenu sans assistance d'avocat.",
    miranda_incomplete: "Droits Miranda incomplets ou absents.",
    night_pressure: "Pressions ou interrogatoires nocturnes.",
    seizure_no_warrant: "Saisie de biens sans mandat valable.",
    ankle_no_order: "Tentative d'imposition de bracelet sans décision judiciaire.",
  };
  const on = Object.entries(flags ?? {}).filter(([, v]) => v);
  if (!on.length) return "";
  return on.map(([k]) => `<p>${esc(map[k] ?? k)}</p>`).join("");
}

export function buildLegalBasisBlock(modules: Record<string, boolean>): string {
  const refs: string[] = [];
  if (modules.const_30) refs.push("Constitution art. 30");
  if (modules.const_35_36) refs.push("Constitution arts. 35-36");
  if (modules.const_38) refs.push("Constitution art. 38");
  if (modules.const_41) refs.push("Constitution art. 41");
  if (modules.const_42) refs.push("Constitution arts. 41-42");
  if (modules.const_62) refs.push("Constitution art. 62");
  if (modules.proc_191) refs.push("Code de procédure criminelle art. 191");
  if (!refs.length) return "Fondements juridiques invoqués au corps de l'acte.";
  return `Visa : ${refs.join(" ; ")}.`;
}

export function expandProcedureActBody(templateKey: string, params: ProcedureActParams): string {
  const intro = params.introNote?.trim()
    ? `<p>${esc(params.introNote)}</p>`
    : "";

  switch (templateKey) {
    case "chronologie_factuelle": {
      const seqs = params.sequences ?? [];
      const blocks = seqs
        .map((seq) => {
          const entries = (seq.entries ?? [])
            .map(
              (e) =>
                `<tr><td>${esc(e.time)}</td><td>${esc(e.place)}</td><td>${esc(e.fact)}</td><td>${esc(e.tag)}</td></tr>`,
            )
            .join("");
          return `<h3>${esc(seq.label || "Séquence")}</h3><table class="grid"><tr><th>Heure</th><th>Lieu</th><th>Fait</th><th>Tag</th></tr>${entries}</table>`;
        })
        .join("");
      const wit = (params.witnesses ?? [])
        .map((w) => `<li>${esc(w.name)} — ${esc(w.role)}</li>`)
        .join("");
      const cert =
        params.timeCertification === "approx"
          ? "Les horaires sont certifiés approximatifs."
          : "Les horaires sont certifiés exacts.";
      return `${intro}<h2>Chronologie</h2>${blocks || "<p class='muted'>Aucune séquence.</p>"}<h3>Témoins cités</h3><ul>${wit || "<li>—</li>"}</ul><h3>Pièces à joindre</h3>${listItems(params.attachmentTodos)}<p><em>${cert}</em></p>`;
    }
    case "declaration_client": {
      const ii = params.denyAllFacts
        ? "<p><strong>Je ne reconnais aucun des faits reprochés.</strong></p>"
        : `<p>${esc(params.recognizedFacts || "Contexte factuel exposé ci-après.")}</p>`;
      const denials = (params.denials ?? []).map((d) => `<li>${esc(d)}</li>`).join("");
      const abuses = abuseParagraphs(params.abuseFlags);
      const reqs = (params.numberedRequests ?? [])
        .map((r, i) => `<li>${esc(r.text || `Demande ${i + 1}`)}</li>`)
        .join("");
      return `${intro}
<h2>I. Identité et représentation</h2>
<p>Je suis assisté(e) exclusivement par le cabinet S·CORP. et refuse toute audition sans avocat.</p>
<h2>II. Ce que je reconnais / contexte</h2>${ii}
<h2>III. Ce que je dénie</h2><ul>${denials || "<li>—</li>"}</ul>
<h2>IV. Déroulement et atteintes</h2>${abuses || "<p>Aucune atteinte signalée.</p>"}<p>Renvoi à la chronologie jointe le cas échéant.</p>
<h2>V. Fondements invoqués</h2><p>Voir visa en tête.</p>
<h2>VI. Demandes</h2><ol>${reqs || "<li>Communication intégrale du dossier.</li>"}</ol>`;
    }
    case "pg_prise_en_charge_communication": {
      const demands = (params.demands ?? []).slice(0, 8);
      const items = demands
        .map((d, i) =>
          d.enabled !== false
            ? `<li><strong>${i + 1}.</strong> ${esc(d.wording || `Demande n°${i + 1}`)}</li>`
            : "",
        )
        .filter(Boolean)
        .join("");
      const h = params.deadlineHours ?? "48";
      return `${intro}
<p>Constitution d'avocat et constat d'information absente ou partielle (Const. 41-42 ; Proc. 105-2, 165-2).</p>
<h2>Demandes</h2><ol>${items || "<li>Confirmation écrite des chefs retenus.</li>"}</ol>
<p><strong>Délai impératif : ${esc(h)} heures.</strong> À défaut, saisine du juge par requête incidente (Proc. 191).</p>`;
    }
    case "plainte_reclamation_331":
      return `${intro}
<h2>Plainte (art. 331)</h2>${listItems((params.grievances ?? []).filter((g) => g.enabled).map((g) => g.text ?? ""))}
<h2>Réclamation — recours effectif (arts. 62 et 330)</h2>
<p>Demande de contrôle des atteindre, conservation des traces et exclusion des preuves irrégulières.</p>`;
    case "urgence_defense":
      return `${intro}
<p>Notification immédiate au détenteur et copie PG (Const. 38 ; Proc. 105-2).</p>
<p>Demande d'assistance immédiate aux interrogatoires (Proc. 130).</p>
<p>Observations et réserves sur PV (Proc. 133, 819, 823).</p>
<p>Demande de consultation médicale (Proc. 131).</p>`;
    case "habeas_retention":
      return `${intro}
<p>Contestations sur délais (Proc. 125-4, 218) et contrôle immédiat de la légalité (Proc. 219, habeas corpus).</p>`;
    case "mise_en_demeure_42":
      return `${intro}
<p>Mise en demeure de communiquer sous délai strict (Const. 42, 61, 62) avant incident devant le juge.</p>`;
    case "pg_orientation": {
      const mode = esc(params.pgMode || "classement");
      return `${intro}<p>Requête au Procureur — mode : <strong>${mode}</strong> (Proc. 167, 173, 169-170, 175-176 ; Const. 35-36 ; Proc. 133).</p>`;
    }
    case "juge_incident": {
      const rub = (params.incidentRubrics ?? [])
        .filter((r) => r.enabled)
        .map((r) => `<li>${esc(r.key)} : ${esc(r.detail)}</li>`)
        .join("");
      return `${intro}<h2>Incident unique (Proc. 191)</h2><ul>${rub || "<li>Exclusion de preuve</li>"}</ul>`;
    }
    case "biens_mesures":
      return `${intro}
<p>Restitution biens saisis (Proc. 149, 1357) ; mandat de libération (Proc. 156) ; bracelet/contrôle (Proc. 179, 179-4, 220 ; Const. 50).</p>`;
    case "memoire_defense":
      return `${intro}
<p>Mémoire de défense (Proc. 185, 187-188, 194) : discussion chef par chef, témoins, dispositif.</p>`;
    case "attestation_temoin":
      return `${intro}
<p><strong>Témoin :</strong> ${esc(params.witnessName)} — Lien : ${esc(params.witnessLink)}</p>
<p>${esc(params.witnessNarrative)}</p>
<p class="muted">Tout faux témoignage expose à des sanctions pénales.</p>`;
    default:
      return intro || "<p>Contenu de l'acte.</p>";
  }
}