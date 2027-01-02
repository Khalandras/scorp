import { escapeHtml } from "@/lib/html-escape";
import { CHARGE_POSITION_LABELS, checkedLabels } from "@/lib/legal-acts/legal-act-checklists";
import { formatActDate } from "@/lib/legal-acts/legal-act-date";
import { legalActOptionLabel } from "@/lib/legal-acts/legal-act-field-labels";

export type ProcedureActParams = Record<string, unknown> & {
  modules?: Record<string, boolean>;
  sequences?: {
    label: string;
    entries?: { time?: string; place?: string; fact?: string; tag?: string }[];
  }[];
  witnesses?: { name?: string; role?: string }[];
  attachmentTodos?: string[];
  attachmentKinds?: Record<string, boolean>;
  attachmentFree?: string;
  denials?: string[];
  denyAllFacts?: boolean;
  recognizedFacts?: string;
  abuseFlags?: Record<string, boolean>;
  numberedRequests?: { text?: string }[];
  demands?: { enabled?: boolean; wording?: string }[];
  grievances?: { enabled?: boolean; text?: string }[];
  incidentRubrics?: { enabled?: boolean; key?: string; detail?: string }[];
  pgMode?: string;
  agentTarget?: string;
  timeCertification?: string;
  deadlineHours?: string;
  senderMode?: string;
  actReference?: string;
  proceedingRef?: string;
  chargesNote?: string;
  previousRequest?: string;
  requestedPieces?: Record<string, boolean>;
  requestedPiecesFree?: string;
  jurisdiction?: string;
  hearingDate?: string;
  defenseFacts?: string;
  proceduralGrounds?: Record<string, boolean>;
  proceduralNote?: string;
  chargeDiscussions?: { charge?: string; position?: string; argument?: string }[];
  defenseEvidence?: string;
  mainRequests?: Record<string, boolean>;
  otherRequests?: string;
  detentionPlace?: string;
  detentionAuthority?: string;
  detentionStart?: string;
  detentionFacts?: string;
  detentionGrounds?: Record<string, boolean>;
  detentionNote?: string;
  detentionRequests?: Record<string, boolean>;
  seizureDate?: string;
  seizureAuthority?: string;
  seizureFacts?: string;
  seizedAssets?: { item?: string; place?: string; right?: string }[];
  contestedMeasures?: string;
  restitutionGrounds?: Record<string, boolean>;
  restitutionNote?: string;
  assetRequests?: Record<string, boolean>;
  ultimateDeadline?: string;
  civilMode?: string;
  amountDue?: string;
  initialDueDate?: string;
  factsSummary?: string;
  dispositif?: string;
  introNote?: string;
  witnessName?: string;
  witnessLink?: string;
  witnessNarrative?: string;
  clientSignatoryName?: string;
  clientSignatureFont?: string;
  linkedChronologieActId?: string;
  matterNumber?: string;
  matterTitle?: string;
  matterId?: string | null;
  clientDisplayName?: string;
  attorneyName?: string;
  legalCorpusKey?: string;
  bodyFree?: string;
  watermarkEnabled?: boolean;
  watermarkPreset?: string;
  watermarkCustomText?: string;
  watermarkOpacity?: number;
};

function esc(s: unknown): string {
  return escapeHtml(String(s ?? ""));
}

function section(title: string, inner: string): string {
  const body = inner.trim();
  if (!body) return "";
  return `<h2>${esc(title)}</h2>${body}`;
}

function sectionH3(title: string, inner: string): string {
  const body = inner.trim();
  if (!body) return "";
  return `<h3>${esc(title)}</h3>${body}`;
}

function freeTextToHtml(raw: string): string {
  const t = raw.trim();
  if (!t) return "";
  return t
    .split(/\n\n+/)
    .map((para) => `<p>${esc(para).replace(/\n/g, "<br/>")}</p>`)
    .join("");
}

function listItems(items: string[] | undefined): string {
  const rows = (items ?? []).map((i) => i.trim()).filter(Boolean);
  if (!rows.length) return "";
  return `<ul>${rows.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`;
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

const PG_MODE_LABELS: Record<string, string> = {
  classement: "Classement sans suite (Proc. 167)",
  abandon_partiel: "Abandon partiel (Proc. 173)",
  requalification: "Requalification (Proc. 169-170)",
  negociation: "Cadre de négociation (Proc. 175-176)",
  irrecevabilite: "Irrecevabilité des déclarations (Const. 35-36)",
};

const CIVIL_MODE_LABELS: Record<string, string> = {
  paiement: "Mise en demeure de payer (créance / facture / dommages)",
  execution_contrat: "Exécution d'obligation contractuelle",
  restitution: "Restitution de bien ou matériel",
  cessation_trouble: "Cessation de trouble ou préjudice",
};

const ATTACHMENT_LABELS: Record<string, string> = {
  sms: "SMS",
  releves: "Relevés d'appels",
  ems: "Certificat EMS",
  photos: "Photos",
  ecrits: "Écrits LSPD/BSAA",
};

function collectAttachments(params: ProcedureActParams): string[] {
  const out: string[] = [];
  const kinds = params.attachmentKinds ?? {};
  for (const [key, on] of Object.entries(kinds)) {
    if (on) out.push(ATTACHMENT_LABELS[key] ?? key);
  }
  if (params.attachmentFree?.trim()) out.push(params.attachmentFree.trim());
  for (const t of params.attachmentTodos ?? []) {
    if (t?.trim()) out.push(t.trim());
  }
  return out;
}

function lines(raw: unknown): string[] {
  return String(raw ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

function orderedList(items: string[]): string {
  return items.length ? `<ol>${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ol>` : "";
}

function communicationNoticeBody(intro: string, params: ProcedureActParams): string {
  const proceeding = params.proceedingRef?.trim();
  const previous = params.previousRequest?.trim();
  const pieces = [
    ...checkedLabels("requestedPieces", params.requestedPieces),
    ...lines(params.requestedPiecesFree),
  ];
  const hours = params.deadlineHours || "48";
  return [
    intro,
    proceeding ? `<p><strong>Procédure concernée :</strong> ${esc(proceeding)}</p>` : "",
    section(
      "I. Rappel de la procédure",
      freeTextToHtml(params.chargesNote ?? "") +
        (previous ? `<p>Demande antérieure restée sans réponse : ${esc(previous)}</p>` : ""),
    ),
    section(
      "II. Obligation de communiquer",
      `<p>L'accusation doit communiquer à la défense les éléments qu'elle entend utiliser au procès, ainsi que les éléments matériels susceptibles d'innocenter la personne poursuivie, de réduire sa responsabilité ou de diminuer la peine encourue (Const. 42). L'avocat peut demander l'accès aux éléments utiles du dossier (Proc. 105-2).</p>`,
    ),
    section(
      "III. Pièces demandées",
      orderedList(pieces) || "<p>Communication de l'ensemble du dossier transmis au Bureau du Procureur (Proc. 165-2).</p>",
    ),
    section(
      "IV. Mise en demeure",
      `<p>Vous êtes mis en demeure de communiquer ces pièces au cabinet dans un délai de <strong>${esc(hours)} heures</strong> à compter de la réception du présent acte. Toute pièce refusée ou inexistante devra être signalée par écrit, avec le motif.</p>
<p>À défaut, la défense saisira le juge d'une demande de production de documents et, le cas échéant, d'exclusion de preuve (Proc. 191-2). Elle réserve l'ensemble de ses droits.</p>`,
    ),
  ]
    .filter(Boolean)
    .join("");
}

const ROMAN = ["I", "II", "III", "IV", "V"];

/** Sections vides omises, numérotation continue. */
function numberedSections(sections: [string, string][]): string {
  return sections
    .filter(([, html]) => html.trim())
    .map(([title, html], i) => section(`${ROMAN[i]}. ${title}`, html))
    .join("");
}

function infoLine(label: string, value: unknown): string {
  const text = String(value ?? "").trim();
  return text ? `<p><strong>${esc(label)} :</strong> ${esc(text)}</p>` : "";
}

function groundsHtml(field: string, checked: unknown, note: unknown): string {
  return listItems(checkedLabels(field, checked)) + freeTextToHtml(String(note ?? ""));
}

function requestsHtml(field: string, checked: unknown, others: unknown): string {
  const items = orderedList([...checkedLabels(field, checked), ...lines(others)]);
  return items ? `<p>La défense demande au juge de :</p>${items}` : "";
}

const TO_COMPLETE = `<p class="muted">Complétez les faits, les moyens et les demandes.</p>`;

function defenseBriefBody(intro: string, params: ProcedureActParams): string {
  const discussions = (params.chargeDiscussions ?? []).filter((c) => c.charge?.trim() || c.argument?.trim());
  const body = numberedSections([
    ["Exposé des faits", freeTextToHtml(params.defenseFacts ?? "")],
    ["Sur la procédure", groundsHtml("proceduralGrounds", params.proceduralGrounds, params.proceduralNote)],
    [
      "Discussion des chefs d'accusation",
      discussions
        .map((c, i) => {
          const position = CHARGE_POSITION_LABELS[c.position || "contestation"] ?? "";
          return `<h3>${i + 1}. ${esc(c.charge?.trim() || "Chef à préciser")}</h3><p><em>${esc(position)}</em></p>${freeTextToHtml(c.argument ?? "")}`;
        })
        .join(""),
    ],
    ["Pièces et témoins de la défense", orderedList(lines(params.defenseEvidence))],
    ["Par ces motifs", requestsHtml("mainRequests", params.mainRequests, params.otherRequests)],
  ]);
  return [
    infoLine("Juridiction", params.jurisdiction),
    infoLine("Audience du", formatActDate(params.hearingDate)),
    intro,
    body || TO_COMPLETE,
  ].join("");
}

function habeasBody(intro: string, params: ProcedureActParams): string {
  const body = numberedSections([
    ["Rappel des faits", freeTextToHtml(params.detentionFacts ?? "")],
    ["Motifs de contestation", groundsHtml("detentionGrounds", params.detentionGrounds, params.detentionNote)],
    ["Demandes", requestsHtml("detentionRequests", params.detentionRequests, params.otherRequests)],
  ]);
  return [
    infoLine("Personne privée de liberté", params.clientDisplayName),
    infoLine("Lieu de rétention", params.detentionPlace),
    infoLine("Autorité détentrice", params.detentionAuthority),
    infoLine("Début de la mesure", params.detentionStart),
    intro,
    "<p>La défense saisit le juge afin qu'il contrôle immédiatement la légalité de la privation de liberté (Proc. 219-1).</p>",
    body || TO_COMPLETE,
  ].join("");
}

function seizedAssetsBody(intro: string, params: ProcedureActParams): string {
  const assets = (params.seizedAssets ?? []).filter((a) => a.item?.trim());
  const rows = assets
    .map((a, i) => `<tr><td>${i + 1}</td><td>${esc(a.item)}</td><td>${esc(a.place)}</td><td>${esc(a.right)}</td></tr>`)
    .join("");
  const body = numberedSections([
    ["Rappel des faits", freeTextToHtml(params.seizureFacts ?? "")],
    [
      "Biens concernés",
      rows
        ? `<table class="grid"><tr><th>N°</th><th>Bien</th><th>Lieu de saisie</th><th>Droit invoqué</th></tr>${rows}</table>`
        : "",
    ],
    ["Mesures de contrôle contestées", listItems(lines(params.contestedMeasures))],
    ["Motifs", groundsHtml("restitutionGrounds", params.restitutionGrounds, params.restitutionNote)],
    ["Demandes", requestsHtml("assetRequests", params.assetRequests, params.otherRequests)],
  ]);
  return [
    infoLine("Date de la saisie", formatActDate(params.seizureDate)),
    infoLine("Service à l'origine de la saisie", params.seizureAuthority),
    intro,
    body || TO_COMPLETE,
  ].join("");
}

export function expandProcedureActBody(templateKey: string, params: ProcedureActParams): string {
  const intro = params.introNote?.trim() ? `<p>${esc(params.introNote)}</p>` : "";

  switch (templateKey) {
    case "chronologie_factuelle": {
      const seqs = params.sequences ?? [];
      const blocks = seqs
        .map((seq) => {
          const entries = (seq.entries ?? []).filter(
            (e) => e.time?.trim() || e.place?.trim() || e.fact?.trim() || e.tag?.trim(),
          );
          if (!entries.length) return "";
          const rows = entries
            .map(
              (e) =>
                `<tr><td>${esc(e.time)}</td><td>${esc(e.place)}</td><td>${esc(e.fact)}</td><td>${esc(e.tag)}</td></tr>`,
            )
            .join("");
          return `${sectionH3(seq.label || "Séquence", `<table class="grid"><tr><th>Heure</th><th>Lieu</th><th>Fait</th><th>Tag</th></tr>${rows}</table>`)}`;
        })
        .filter(Boolean)
        .join("");
      const witRows = (params.witnesses ?? []).filter((w) => w.name?.trim());
      const wit =
        witRows.length > 0
          ? `<ul>${witRows.map((w) => `<li>${esc(w.name)} · ${esc(w.role)}</li>`).join("")}</ul>`
          : "";
      const pieces = listItems(collectAttachments(params));
      const cert =
        params.timeCertification === "approx"
          ? "Les horaires sont certifiés approximatifs au mieux de ma mémoire."
          : params.timeCertification
            ? "Les horaires sont certifiés exacts."
            : "";
      return [
        intro,
        section("Chronologie", blocks),
        sectionH3("Témoins cités", wit),
        sectionH3("Pièces à joindre", pieces),
        cert ? `<p><em>${esc(cert)}</em></p>` : "",
      ]
        .filter(Boolean)
        .join("");
    }
    case "declaration_client": {
      const ii = params.denyAllFacts
        ? "<p><strong>Je ne reconnais aucun des faits reprochés.</strong></p>"
        : params.recognizedFacts?.trim()
          ? `<p>${esc(params.recognizedFacts)}</p>`
          : "";
      const denials = (params.denials ?? []).filter((d) => d.trim());
      const denialBlock =
        denials.length > 0 ? `<ul>${denials.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>` : "";
      const abuses = abuseParagraphs(params.abuseFlags);
      const reqs = (params.numberedRequests ?? []).filter((r) => r.text?.trim());
      const reqBlock =
        reqs.length > 0
          ? `<ol>${reqs.map((r, i) => `<li>${esc(r.text || `Demande ${i + 1}`)}</li>`).join("")}</ol>`
          : "<ol><li>Communication intégrale du dossier.</li></ol>";
      return [
        intro,
        section("I. Identité et représentation", "<p>Je suis assisté(e) exclusivement par le cabinet S·CORP. et refuse toute audition sans avocat.</p>"),
        section("II. Ce que je reconnais / contexte", ii),
        denialBlock ? section("III. Ce que je dénie", denialBlock) : "",
        abuses
          ? section("IV. Déroulement et atteintes", `${abuses}<p>Renvoi à la chronologie jointe le cas échéant.</p>`)
          : "",
        section("V. Fondements invoqués", "<p>Voir visa en tête.</p>"),
        section("VI. Demandes", reqBlock),
      ]
        .filter(Boolean)
        .join("");
    }
    case "pg_prise_en_charge_communication": {
      const demands = (params.demands ?? []).slice(0, 8);
      const items = demands
        .filter((d) => d.enabled !== false && (d.wording?.trim() || true))
        .map((d, i) => `<li><strong>${i + 1}.</strong> ${esc(d.wording || `Demande n°${i + 1}`)}</li>`)
        .join("");
      const h = params.deadlineHours ?? "48";
      return `${intro}
<p>Constitution d'avocat et constat d'information absente ou partielle.</p>
${section("Demandes", items ? `<ol>${items}</ol>` : "<ol><li>Confirmation écrite des chefs retenus.</li></ol>")}
<p><strong>Délai impératif : ${esc(h)} heures.</strong> À défaut, saisine du juge par requête incidente (Proc. 191).</p>`;
    }
    case "plainte_reclamation_331": {
      const g = (params.grievances ?? []).filter((x) => x.enabled && x.text?.trim()).map((x) => x.text!);
      const target = params.agentTarget?.trim()
        ? `<p><strong>Service / agent :</strong> ${esc(params.agentTarget)}</p>`
        : "";
      return `${intro}${target}${section("Plainte (art. 331)", listItems(g))}
${section("Réclamation", "<p>Demande de contrôle des atteintes, conservation des traces et exclusion des preuves irrégulières (arts. 62 et 330).</p>")}`;
    }
    case "urgence_defense":
      return `${intro}
<p>Notification immédiate au détenteur et copie PG.</p>
<p>Demande d'assistance immédiate aux interrogatoires (Proc. 130).</p>
<p>Observations et réserves sur PV (Proc. 130-4, 134-3).</p>
<p>Demande de consultation médicale (Proc. 131).</p>`;
    case "habeas_retention":
      return habeasBody(intro, params);
    case "mise_en_demeure_42":
      return communicationNoticeBody(intro, params);
    case "pg_orientation": {
      const modeKey = params.pgMode || "classement";
      const label = PG_MODE_LABELS[modeKey] ?? modeKey;
      return `${intro}<p>Requête au Procureur : <strong>${esc(label)}</strong>.</p>`;
    }
    case "juge_incident": {
      const rub = (params.incidentRubrics ?? [])
        .filter((r) => r.enabled)
        .map((r) => `<li>${esc(r.key)} : ${esc(r.detail)}</li>`)
        .join("");
      return `${intro}${section("Incident unique (Proc. 191)", rub ? `<ul>${rub}</ul>` : "<ul><li>Exclusion de preuve</li></ul>")}`;
    }
    case "biens_mesures":
      return seizedAssetsBody(intro, params);
    case "memoire_defense":
      return defenseBriefBody(intro, params);
    case "attestation_temoin":
      return `${intro}
<p><strong>Témoin :</strong> ${esc(params.witnessName)} · Lien : ${esc(params.witnessLink)}</p>
<p>${esc(params.witnessNarrative)}</p>
<p class="muted">Tout faux témoignage expose à des sanctions pénales.</p>`;
    case "mise_en_demeure_civile": {
      const mode = CIVIL_MODE_LABELS[params.civilMode ?? "paiement"] ?? params.civilMode;
      const delay = legalActOptionLabel("ultimateDeadline", params.ultimateDeadline || "48h");
      const amount = params.amountDue?.trim()
        ? `<p><strong>Montant réclamé :</strong> ${esc(params.amountDue)}</p>`
        : "";
      const due = params.initialDueDate?.trim()
        ? `<p><strong>Échéance initiale :</strong> ${esc(formatActDate(params.initialDueDate))}</p>`
        : "";
      const facts = params.factsSummary?.trim() ? `<p>${esc(params.factsSummary)}</p>` : "";
      const disp =
        freeTextToHtml(String(params.dispositif ?? "")) ||
        `<p>À défaut de régularisation dans le délai de ${esc(delay)}, saisine des juridictions civiles et, le cas échéant, mesure conservatoire.</p>`;
      return `${intro}
<p><strong>Objet :</strong> ${esc(mode)}</p>
${amount}${due}
${section("Faits et fondement", facts)}
${section("Dispositif", disp)}
<p class="muted">Avertissement : voies de saisie civile et saisie conservatoire envisagées à l'issue du délai.</p>`;
    }
    case "ecrit_libre": {
      const body = freeTextToHtml(String(params.bodyFree ?? ""));
      return [intro, body || "<p class=\"muted\">Rédigez le corps de l'acte ci-dessus.</p>"].filter(Boolean).join("");
    }
    default:
      return intro || "<p>Contenu de l'acte.</p>";
  }
}