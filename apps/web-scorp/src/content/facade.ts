/** Textes vitrine et seuil (cabinet facade). */

import { brand } from "./brand";

export const facadeLabels = {
  internalSpace: "Espace interne",
  internalSpaceLower: "espace interne",
  accessCta: "Accéder à l'espace interne",
  internalSpaceSecure: "espace interne sécurisé",
} as const;

export const facadeHero = {
  kicker: "S·CORP. · 01",
  name: brand.publicHeroTitle,
  subtitle: brand.publicHeroSubtitle,
  lead: "Défense pénale, enquête et conseil devant les juridictions de San Andreas. Trois pôles, une exigence commune.",
  subRosa: "Les affaires sensibles sont traitées hors des circuits grand public, sur audition préalable.",
  quote:
    "La défense ne commence pas à la barre. Elle commence quand le client confie les faits, et quand chaque pièce a été relue.",
  quoteAuthor: "Maître Zachary Sinclair",
  poles: [
    { title: "Legal", text: "Défense pénale" },
    { title: "Inquiry", text: "Enquête privée" },
    { title: "Strategy", text: "Conseil préventif" },
  ],
  readout: [
    "BARREAU · LOS SANTOS",
    "JURIDICTION · SAN ANDREAS",
    "STATUT · GROUPE OUVERT",
  ],
} as const;

export const facadeStatusBar =
  "CONFIDENTIALITÉ · ACCÈS SUR AUDITION · LOS SANTOS";

export const facadeIntro = {
  syncTicker: "SYNCHRONISATION · · ·",
  handshakeLine: `> ${brand.shortName} · TERMINAL VITRINE · ACCÈS LECTURE SEULE`,
  onlineTicker: facadeStatusBar,
} as const;

export const facadeTickerLines = [
  facadeStatusBar,
  "AUDITION · SUR RENDEZ-VOUS UNIQUEMENT · LOS SANTOS",
  "DOCUMENTATION · ANALYSE PRÉALABLE · S·CORP. PRIVÉ",
  "DÉPARTEMENT LEGAL · CELLULE DE DÉFENSE IMMÉDIATE ACTIVE 24/7",
  "PÔLE INQUIRY · VEILLE STRATÉGIQUE SAN ANDREAS",
  "PROTOCOLE DE CONFIDENTIALITÉ NIVEAU OMEGA · ACCÈS SUR AUDITION",
] as const;

export const facadeHudSystem = {
  siteRef: brand.hudRef,
  sectorPublic: "SECTEUR · PUBLIC",
  sectorGate: "SECTEUR · ACCÈS",
} as const;

export const facadeHudBreadcrumb = {
  expertises: "Expertises",
  cabinet: "Le cabinet",
  honoraires: "Honoraires",
  contact: "Contact",
  mentions: "Mentions légales",
  login: "Connexion",
  onboarding: "Demande d'accès",
} as const;

export type FacadeHudBreadcrumbKey = keyof typeof facadeHudBreadcrumb;

export const facadeCharterBand = {
  kicker: "Charte",
  title: "Trois engagements",
  linkLabel: "Le cabinet",
} as const;

export const facadeCharterRedactedClause =
  "Canal d'urgence et filière renseignement : activation sur protocole cabinet uniquement, sans diffusion hors entretiens prévus.";

export const facadeExpertisesRedactedClause =
  "Intervention immédiate hors plages de permanence : cellule Inquiry mobilisable sur dossiers sensibles, sous accord préalable du cabinet.";

export const facadeCharter = [
  {
    n: "01",
    title: "Confidentialité",
    text: "Aucune communication sans accord écrit du client. Le silence n'est pas une option, c'est une obligation.",
  },
  {
    n: "02",
    title: "Rigueur",
    text: "Procédure et fondements documentés à chaque étape. Aucune décision sans pièce relue.",
  },
  {
    n: "03",
    title: "Exigence",
    text: "Défense active, sans promesse irréaliste sur l'issue. Les engagements du cabinet sont tenus.",
  },
] as const;

export const facadeStats = [
  { value: "15+", label: "Années d'intervention à Los Santos" },
  { value: "24h", label: "Délai cible de premier retour (espace interne)" },
  { value: "3", label: "Pôles : Legal, Inquiry, Strategy" },
] as const;

export const facadeTeamLead = {
  displayName: "Zachary Sinclair",
  roleLine: "CEO · Named partner",
  title: "Avocat au barreau · défense pénale",
  bio: "Stratégie procédurale, négociation avec le Bureau du Procureur et plaidoirie devant les juridictions de San Andreas.",
  hudRef: "DIRECTION · LEGAL",
} as const;

export const facadeTeamPartner = {
  displayName: "Lazarus Sinclair",
  roleLine: "Associé · Named partner",
  title: "Avocat au barreau · défense et instruction",
  bio: "Co-direction des dossiers sensibles, instruction pénale, consolidation de preuves et plaidoirie. Le pôle Inquiry du groupe appuie ses stratégies.",
  hudRef: "ASSOCIÉ · CORP",
} as const;

/** Mini bio vitrine si le profil portail n'en a pas encore (clé = nom affiché en minuscules). */
export const facadeVitrineTeamBios: Record<string, string> = {
  "lazarus sinclair":
    "Associé fondateur, named partner. Défense pénale, instruction et coordination du pôle Inquiry du groupe.",
  "zachary sinclair":
    "CEO, named partner. Direction du pôle Legal et représentation devant le Procureur et les juridictions.",
};

export const facadeCabinet = {
  intro: [
    `${brand.shortName} regroupe à Los Santos défense pénale, enquête privée et conseil stratégique pour une clientèle choisie.`,
    "Maître Zachary Sinclair assure la direction du groupe. Maître Lazarus Sinclair, associé et named partner, mène les dossiers avec la même exigence. La charte de confidentialité s'applique à l'ensemble de la structure.",
    "Chaque dossier fait l'objet d'une analyse documentée avant toute stratégie de plaidoirie, de terrain ou de transaction.",
  ],
  milestones: [
    { year: "Origine", text: "Lignée Sinclair, implantation progressive à Los Santos." },
    { year: "Structure", text: "Constitution de S·CORP. : Legal, Inquiry, Strategy." },
    { year: "Aujourd'hui", text: "Portail interne, registres documentés, forfaits publics indicatifs." },
  ],
  confidentiality:
    "Les échanges sensibles passent par l'espace interne sécurisé. Le cabinet ne traite pas les sollicitations informelles non authentifiées.",
} as const;

export const facadeContact = {
  headerNote:
    "Composez la centrale S·CORP. ou utilisez le formulaire ci-dessous. Les dossiers en cours passent par l'espace interne authentifié.",
  centralTitle: "Centrale S·CORP.",
  centralNote:
    "Pour joindre le cabinet à Los Santos, passez par la centrale S·CORP. (radiocommande ou ligne dédiée). Aucun numéro direct cabinet n'est publié sur ce site.",
  centralAlt:
    "Vous pouvez aussi nous écrire via le formulaire : le message est reçu par l'équipe du cabinet.",
  cabinetNote: "Urgence pénale : centrale ou espace interne une fois identifié.",
  confidentialNote:
    "Les pièces sensibles et les échanges liés à un dossier ne transitent pas par la vitrine. Clients identifiés : espace interne et onglet Échanges.",
  recommendation: "Premiers contacts : sur recommandation ou après entretien structuré.",
  formTitle: "Formulaire de contact",
  formSubjectLabel: "Objet",
  formNameLabel: "Nom complet",
  formContactLabel: "Comment vous joindre (téléphone, courriel, autre)",
  formMessageLabel: "Message",
  formConsentLabel: "J'accepte que ce message soit traité par le cabinet aux fins de recontact.",
  formSubmit: "Envoyer",
  formSuccess: "Message enregistré. Le cabinet vous recontactera selon l'urgence et la disponibilité.",
  formError: "Envoi impossible. Réessayez dans quelques minutes.",
  subjectKinds: {
    GENERAL: "Question générale",
    URGENCE: "Urgence",
    DOSSIER: "Dossier / affaire",
    CONTRAT: "Contrat / embauche",
    FACTURATION: "Honoraires / facturation",
    PIECE: "Transmission d'information",
  } as const,
} as const;

export const facadeMentions = {
  pageDescription:
    "Cadre réglementaire du cabinet à Los Santos. En fin de page, lien vers les mentions légales de l'éditeur du site.",
  intro:
    `Document établi pour le cabinet ${brand.legalName}, Los Santos, Comté de San Andreas. Il ne se substitue pas au droit applicable dans votre juridiction réelle.`,
  sections: [
    {
      id: "cabinet",
      title: "Identification du cabinet",
      body: brand.regulatoryMentions.denomination,
    },
    {
      id: "barreau",
      title: "Barreau et exercice",
      body: brand.regulatoryMentions.barreau,
    },
    {
      id: "deontologie",
      title: "Déontologie et confidentialité",
      body: "Secret professionnel, conflits d'intérêts et publicité conforme aux règles de l'ordre. Aucune promesse de résultat sur la vitrine publique.",
    },
    {
      id: "clientele",
      title: "Clientèle et correspondances",
      body: "Premiers contacts sur recommandation ou après entretien structuré. Les dossiers et pièces sensibles ne transitent pas par les canaux publics du site.",
    },
    {
      id: "honoraires",
      title: "Honoraires",
      body: "Convention d'honoraires écrite avant toute mission. Forfaits hebdomadaires particuliers et entreprises sur la vitrine, suppléments pour actes judiciaires hors forfait. Montants confirmés au premier contact.",
    },
    {
      id: "registres",
      title: "Registres internes",
      body: "Les registres internes du cabinet ne sont consultables que par les collaborateurs habilités, selon les procédures en vigueur.",
    },
  ],
  realLegal: {
    id: "editeur",
    title: "Éditeur du site internet",
    body: `Le domaine ${brand.siteHost} est exploité dans le cadre du projet Khalandras. Hébergement, contact, données personnelles, droits des utilisateurs et propriété intellectuelle au sens du droit français sont décrits sur le site principal.`,
    href: "https://khalandras.eu/legal",
    linkLabel: "Mentions légales · Khalandras",
    note: "Lien sortant vers l'éditeur technique du site.",
  },
  easterEgg:
    "Les registres internes du cabinet ne sont consultables que par les collaborateurs habilités, selon les procédures en vigueur.",
} as const;

export const facadeGate = {
  secureChannelLabel: "Espace interne",
  internalBadge: "ESPACE INTERNE · PORTAIL CABINET & PARTENAIRES",
  profileIndividual: "Suivi des procédures et dossiers confiés au cabinet.",
  profileEmployer: "Mandats, contrats de personnel et conventions entre structures.",
  profileStaff: "Dossiers, outils juridiques et coordination interne.",
  loginTitle: "Portail cabinet",
  loginDescription: "Accès réservé aux clients, partenaires et collaborateurs S·CORP.",
  loginAsideTitle: "Espace interne",
  loginAsideBody: "Identifiez-vous pour consulter vos dossiers et mandats.",
  loginClients: "Consultation des affaires qui vous sont confiées.",
  loginStaff: "Associés : dossiers, outils pénal et administration des accès.",
  loginExistingAccountTitle: "J'ai déjà un compte",
  loginInvitationTitle: "Première connexion",
  loginInvitationBody:
    "Ouvrez un accès avec votre identité civile, ou activez une accréditation nominative transmise par le cabinet.",
  loginDiscordSectionTitle: "Discord",
  loginCredentialsCta: "Se connecter",
  loginCardTitle: "Identification au portail",
  loginUsernameLabel: "Identifiant cabinet",
  loginUsernamePlaceholder: "Identifiant de connexion (pas le nom affiché)",
  loginCredentialsLead:
    "Collaborateurs, clients et entreprises : un seul formulaire pour accéder à votre espace.",
  loginPasswordLabel: "Mot de passe",
  loginTabletProcedureTitle: "Procédure terminal tablette",
  loginTabletProcedureBody:
    "Après identification, si l'écran du terminal reste vide alors que l'accès est validé : rangez l'appareil, attendez quelques secondes, puis ouvrez à nouveau le portail depuis la tablette. Ne relancez pas l'identification tant que le terminal n'a pas été refermé.",
  loginTabletProcedureFooter:
    "Si le terminal reste muet, utilisez « Réinitialiser la session » ci-dessous puis reprenez la procédure.",
  loginErrorCredentials: "Identifiant ou mot de passe incorrect.",
  loginErrorAuthConfig:
    "Connexion temporairement indisponible. Réessaie dans un instant ou utilise Discord.",
  loginLoggedOutBanner: "Vous êtes déconnecté. Reconnectez-vous pour accéder au portail.",
  loginErrorSession:
    "Session non retenue sur ce terminal. Rechargez la page de connexion, puis réessayez. Vous pouvez aussi réinitialiser la session ci-dessous.",
  loginErrorCefForm: "Session de formulaire expirée. Rechargez la page puis réessayez.",
  loginErrorRateLimit:
    "Trop de tentatives. Attendez quelques minutes avant de réessayer.",
  loginDiscordDivider: "ou",
  loginDiscordCta: "Connexion via Discord",
  loginCta: "Se connecter avec Discord",
  loginFirstVisit:
    "Première visite ? Ouvrez un accès via l'onglet « Créer un accès », ou activez une accréditation nominative transmise par le cabinet. Ensuite, complétez le rattachement dans le sas d'affiliation.",
  discordHint:
    "Discord est facultatif : vous pouvez l'associer plus tard depuis Mon compte pour vous connecter sans saisir votre mot de passe.",
  trustOrigin: `Site officiel hébergé sur ${brand.siteHost}. Les identifiants ne quittent pas cette page.`,
  trustParent: "Projet Khalandras",
  trustParentUrl: "https://khalandras.eu",
  loginOAuthRetry:
    `La connexion a été interrompue (souvent à cause d'un avertissement navigateur ou de cookies obsolètes). Supprimez les cookies de ${brand.siteHost}, puis réessayez dans le même onglet.`,
  onboardingDescription:
    "Complétez ce formulaire pour que la direction du cabinet valide votre profil.",
  onboardingInternal: "Sans invitation nominative, complétez ce formulaire pour une demande d'accès classique.",
} as const;

export const facadeOnboarding = {
  createOrgCardTitle: "Enregistrer une nouvelle société auprès de S·CORP",
  createOrgCardHint: "Création de la fiche employeur et accès dirigeant immédiat.",
  createOrgLead:
    "La structure est enregistrée au nom de S·CORP. Vous serez désigné patron titulaire sur le portail.",
  createOrgSubmit: "Enregistrer la société",
  createOrgSuccess: "Société enregistrée. Vos accès dirigeant sont actifs.",
  createOrgOpenDossier: "Ouvrir le dossier structure",
  createOrgError: "Enregistrement refusé. Vérifiez les champs ou contactez le cabinet.",
  createOrgRateLimited: "Trop de créations récentes. Réessayez plus tard.",
  compteCreateOrgLink: "Enregistrer une société",
  orgRoleCeo: "Patron titulaire",
  orgRoleCoOwner: "Co-patron",
  orgRoleManager: "Responsable",
  orgAccessBadgeMandatsLecture: "Mandats (lecture)",
  orgAccessBadgeMandatsGestion: "Mandats",
  orgAccessBadgeCdi: "CDI",
  orgAccessBadgeCdiFinalisation: "Finalisation CDI",
  orgAccessBadgeB2b: "Conventions B2B",
  orgAccessBadgeAffaires: "Affaires structure",
  orgAccessBadgeGouvernance: "Gestion des accès",
  orgAccessBadgeFiche: "Fiche structure",
} as const;

export const facadeInvitation = {
  titleGeneric: "Invitation à l'espace sécurisé",
  leadGeneric: "Accès réservé aux personnes invitées par le cabinet.",
  titleEmployer: "Invitation · représentant de la structure",
  titleMatter: "Invitation · dossier confié",
  titleClient: "Invitation · espace client",
  body: "Créez un identifiant cabinet ou connectez-vous pour activer l'accès prévu par votre conseil.",
  createAccount: "Créer mon compte",
  orLogin: "Déjà un compte ?",
  loginExisting: "Me connecter puis activer l'invitation",
  discordOptional: "Connexion Discord (optionnel)",
  useInviteConnected: "Activer cette invitation",
  registerTitle: "Création de compte",
  registerLead: "Choisissez un identifiant et un mot de passe pour l'espace sécurisé S·CORP.",
  fieldUsername: "Identifiant cabinet (unique)",
  fieldPassword: "Mot de passe (12 caractères minimum)",
  fieldPasswordConfirm: "Confirmer le mot de passe",
  fieldDisplayName: "Nom affiché dans l'espace client",
  registerSubmit: "Créer le compte",
  errorInvalid: "Cette invitation n'est plus valide.",
  errorExpired: "Cette invitation a expiré. Demandez un nouveau lien au cabinet.",
  errorConsumed: "Cette invitation a déjà été utilisée.",
  staffPanelTitle: "Lien d'invitation",
  staffPanelCopy: "Copier le lien",
  staffPanelGenerate: "Générer un lien",
  staffPanelRevoke: "Révoquer",
  titleB2bSigner: "Invitation · contrat entre structures",
  titleEmployerDirigeant: (orgName: string) => `Dirigeant · ${orgName}`,
  leadEmployer:
    "Créez votre compte pour prendre la direction de cette fiche employeur sur le portail.",
  leadB2bSigner:
    "Créez votre compte pour représenter votre structure et poursuivre le contrat entre entreprises.",
  stepsEmployer: ["Lien personnel", "Compte cabinet", "Dossier structure"],
  stepsB2bSigner: ["Lien personnel", "Compte cabinet", "Contrat B2B"],
  createAccountEmployer: "Créer mon compte",
  useInviteEmployer: (orgName: string) => `Devenir dirigeant de ${orgName}`,
  useInviteB2bSigner: (orgName: string) => `Représenter ${orgName}`,
  discordOtherMethod: "Autre façon de se connecter",
  errorOrgAlreadyOwned:
    "Cette structure a déjà un dirigeant. Connectez-vous avec le compte qui gère cette entreprise.",
  errorCredentialsRequired:
    "Définissez d'abord un identifiant cabinet et un mot de passe (section Sécurité du compte), puis réactivez l'invitation.",
  defineCabinetCredentials: "Définir identifiant cabinet",
  credentialsPendingEmployer:
    "Votre compte est connecté mais sans identifiant cabinet. Complétez la section Sécurité ci-dessous, puis revenez activer l'invitation.",
  returnToInvitation: "Revenir à l'invitation",
  fieldUsernameHint:
    "Sert à vous connecter au portail (distinct du nom affiché ou du pseudo Discord).",
  registerTitleEmployer: "Compte dirigeant",
  registerLeadEmployer: (orgName: string) =>
    `Identifiant cabinet pour diriger ${orgName}. Après validation, vous arrivez sur le dossier de la structure.`,
  registerTitleB2bSigner: "Compte pour signer le contrat",
  registerLeadB2bSigner: (orgName: string) =>
    `Identifiant cabinet pour représenter ${orgName} sur le contrat entre structures.`,
  staffEmployerPanelTitle: "Inviter le dirigeant",
  staffEmployerPanelLead:
    "Transmettez le message ci-dessous (Discord, rendez-vous). Lien valable 14 jours, usage unique.",
  staffEmployerNoOwnerBadge: "Dirigeant non rattaché",
  staffPanelCopyMessage: "Copier le message",
  staffEmployerMessageTemplate: (orgName: string, url: string) =>
    `Voici ton accès dirigeant pour ${orgName} sur le portail S·CORP. : ${url}\nUne fois le compte créé, tu arrives sur le dossier de la structure. Lien valable 14 jours, usage unique.`,
} as const;

export const facadePortalNotifications = {
  bellAria: "Notifications cabinet",
  panelTitle: "Signaux cabinet",
  markAllRead: "Tout lu",
  empty: "Aucun signal pour le moment.",
  localDirty: "Modifications locales non enregistrées",
  visitorAccessPending: "Accès en cours d'examen",
  clientActsReview: "Actes clients à valider : {count}",
  openMattersLabel: "{count} affaires ouvertes",
  adminAccessPending: "{count} demandes d'accès en attente",
  adminPatronPending: "{count} rattachements dirigeants en attente",
  adminB2bPending: "{count} dossiers B2B à visaer",
  adminPasswordPending: "{count} demandes mot de passe en attente",
} as const;

export const facadePortalNav = {
  home: "Accueil",
  account: "Mon compte",
  mattersClient: "Mon affaire",
  mattersStaff: "Affaires",
  inboxClient: "Messages",
  inboxStaff: "Boîte de réception",
  code: "Code pénal",
  structureHub: "Entreprise & partenariats",
  structureHubStaff: "Mandats clients",
  clientHomeBannerTitle: "Vos dossiers",
  alertPartnerships: "Partenariats",
  messagesCardTitle: "Messages",
  messagesCardText: "Échanges avec le cabinet sur vos dossiers.",
  mattersCardText: "Suivi des affaires qui vous concernent.",
  conventionsListLink: "Voir tous les contrats entre structures",
  structureLinkFromMatter: "Entreprise & partenariats",
  hudChannelClient: "Espace client · S·CORP.",
} as const;

export const facadePortal = {
  visitorBanner:
    "Accès visiteur : rattachez un dossier client, une structure employeur ou transmettez une demande d'accréditation depuis Mon compte ou l'assistant d'entrée.",
  visitorPendingCardTitle: "Compte en attente d'habilitation",
  visitorPendingCardText:
    "Complétez votre identité dans Mon compte ou contactez le secrétariat S·CORP.",
  patronWelcome: (orgName: string) =>
    `Compte activé. Vous êtes dirigeant de ${orgName}. Mandats, personnel et contrats B2B sont accessibles depuis ce dossier.`,
  patronWelcomeDismiss: "Fermer",
  welcomeSuffix: "Portail confidentiel.",
  accountCardTitle: "Mon compte",
  accountCardText: "Identité cabinet, portrait professionnel et coordonnées.",
  hudChannelLabel: "ESPACE INTERNE · PORTAIL CABINET",
} as const;

export const facadePortalContracts = {
  kicker: "Structures employeur",
  listTitle: "Entreprise & partenariats",
  listTitleStaff: "Mandats clients",
  listLead:
    "Par structure : personnel (CDI), mandats avec " +
    brand.legalName +
    " et accords avec d'autres employeurs. Les affaires liées restent dans Mon affaire.",
  listLeadStaff:
    "Par structure : CDI (personnel), mandats cabinet, contrats entre employeurs et affaires.",
  cardTitle: "Entreprise & partenariats",
  cardText: "Personnel, mandat cabinet et partenariats commerciaux avec d'autres structures.",
  interOrgContractLink: "Contrats entre structures",
  interOrgContractHint:
    "Liste globale des accords entre employeurs (accès aussi depuis chaque dossier structure).",
  dossierCabinetMandate: "Nouveau mandat cabinet",
  dossierInterOrgContract: "Contrat avec une autre structure",
  newDocumentChooserTitle: "Nouveau document",
  newDocumentChooserLead: "Choisissez le type d'acte pour cette structure.",
  newDocumentMandatTitle: "Mandat avec le cabinet",
  newDocumentMandatText: "S·CORP. vous représente ou vous conseille en tant que client.",
  newDocumentMandatDisabled: "Rédigé par le cabinet. Contactez S·CORP. pour lancer un mandat.",
  newDocumentB2bTitle: "Accord avec une autre structure",
  newDocumentB2bText: "Partenariat commercial entre deux employeurs, sans que le cabinet soit partie.",
  newDocumentCdiTitle: "CDI salarié",
  newDocumentCdiText: "Contrat de travail pour un membre du personnel de la structure.",
  enterpriseDossierLink: "Dossier contrats cabinet (CDI et mandats cabinet)",
  orgIbanMissingWarning:
    "Aucun IBAN professionnel enregistré. Les virements paie et factures exigent un compte LS (ex. LS76 9659 9043).",
  cdiIbanMissingWarning:
    "IBAN salarié ou employeur non renseigné : le contrat pourra être finalisé, mais prévoyez les virements en jeu.",
  engagementCabinetIbanMissingWarning:
    "IBAN cabinet absent : le mandat pourra être validé, mais indiquez un compte LS pour les virements honoraires.",
  payModelIntro:
    "Le plafond indiqué pour le grade est un maximum barème S·CORP, pas un salaire imposé chaque semaine.",
  payModelFixed:
    "Forfait : montant fixe hebdomadaire au contrat, sans complément variable prévu dans le texte.",
  payModelBaseParticipation:
    "Base + intéressement : une base garantie chaque semaine, plus une part variable selon la clause participation, le total ne dépasse pas le plafond du grade.",
  payModelParticipationOnly:
    "Intéressement seul : pas de base garantie, rémunération variable plafonnée selon la clause participation.",
  payModelBarèmeReminders: [
    "Plafonds hebdomadaires par grade, pas un salaire imposé.",
    "Intéressement : respect des clauses participation et du plafond du grade.",
    "Override hors barème : réservé manager, motif obligatoire.",
  ],
} as const;

export const facadePortalEngagements = {
  navLabel: "Mandats cabinet",
  pageTitle: "Atelier mandats cabinet",
  pageKicker: "Brouillons",
  pageLead:
    "Actes où le cabinet est prestataire (client + " +
    brand.legalName +
    "). Les mandats signés sont dans chaque dossier, onglet Mandats cabinet. Chaque PDF crée une révision archivée.",
  clientOrgSectionTitle: "Entreprise cliente",
  clientOrgLead: "Chaque mandat cabinet est rattaché à une fiche employeur.",
  newDocumentTitle: "Nouveau mandat cabinet",
  newDocumentLead: "Le modèle engage la structure choisie avec le cabinet, pas une autre entreprise.",
  templateCardSubtitle: (pole: string) => `${brand.legalName} · ${pole}`,
  orgLockedBanner:
    "Vous rédigez un mandat avec le cabinet, pas un contrat avec une autre structure.",
  orgLockedB2bLink: "Contrat entre structures",
  linkToB2bHub: "Voir tous les contrats entre structures",
} as const;

export const facadePortalLegalActs = {
  hubTitle: "Atelier d'actes",
  hubKicker: "Écrits du cabinet",
  hubLead:
    "Rédigez seul, sans client, entreprise ni mandat : mises en demeure, écrits libres, déclarations et requêtes. Le dossier reste facultatif. Export d'un document JPEG pour Discord et MDT.",
  homeTeaser: "Mises en demeure, écrits et requêtes, sans client ni mandat.",
  featuredTitle: "À rédiger seul",
  newAct: "Nouveau acte",
  underElbow: "Sous le coude",
  recentActs: "Actes récents",
  attachMatter: "Rattacher à une affaire",
  publishJpeg: "Générer le document JPEG",
  copyDiscordMemo: "Copier le mémo Discord",
  saveDraft: "Enregistrer le brouillon",
  matterPanelTitle: "Actes et écrits de procédure",
  matterWriteAct: "Rédiger un acte",
  openAtelier: "Ouvrir l'atelier d'actes",
  navLabel: "Atelier d'actes",
} as const;

export const facadeClientActs = {
  navLabel: "Mes actes",
  title: "Mes actes",
  kicker: "Rédaction assistée",
  lead: "Préparez votre acte, puis envoyez-le au cabinet. Un avocat le relit, le signe et le publie.",
  homeTeaser: "Mise en demeure, plainte, déclaration : rédigez, le cabinet valide.",
} as const;

export const facadePortalB2b = {
  listTitle: "Contrats entre structures",
  listKicker: "Portail",
  listLead:
    "Accord commercial entre deux employeurs. Le cabinet peut viser ou valider des offres ; il n'est pas partie au contrat.",
  newButton: "Nouveau contrat entre structures",
  detailKicker: "Contrat entre structures",
  backToList: "Liste des contrats",
  emptyList:
    "Aucun contrat entre structures pour le moment. Une offre catalogue approuvée par le cabinet ne crée pas encore de contrat : il faut lancer « Nouveau contrat entre structures » et terminer le formulaire.",
  emptyListApprovedCatalogHint:
    "Vous avez des offres catalogue validées : elles sont prêtes à être choisies dans un nouveau contrat, pas visibles ici tant que le brouillon n'est pas enregistré.",
  newPageTitle: "Nouveau contrat entre structures",
  linkToAtelier:
    "Besoin d'un mandat avec le cabinet ? Ouvrir l'atelier mandats cabinet",
  tabDossierLabel: "Contrats entre structures",
  tabDossierLead:
    "Partenariats commerciaux où cette structure est partie A ou B (distinct des mandats cabinet).",
  adminVisaTitle: "Visa contrats entre structures",
  adminNavLabel: "Contrats structures",
  signerWelcome:
    "Compte activé. Vous représentez votre structure sur ce contrat. Consultez les détails puis validez l'acceptation si tout est en ordre.",
  signerWelcomeDismiss: "Fermer",
  newPageLead:
    "Vous rédigez pour votre structure (partie A). Choisissez l'entreprise partenaire, les prestations, puis signez pour les deux parties.",
  newSteps: ["Partenaire", "Contenu", "Validation", "Documents"] as const,
  listCabinetFootnote:
    "S·CORP. peut viser un projet ou valider une offre catalogue ; le cabinet n'est pas co-contractant.",
  wizardAdvancedOptionsTitle: "Options avancées",
  signBothPartiesButton: "Signer pour les deux parties",
  payerDefaultHint: "Facturation du forfait : votre structure (partie A).",
  payerAdvancedLabel: "Structure qui paie le forfait",
  b2bIbanHint:
    "IBAN professionnels (format LS). Préremplis depuis les fiches structure ; modifiables ici pour le texte du contrat.",
  wizardContinue: "Continuer",
  wizardBack: "Revenir",
  wizardStepLocked: "Complétez l'étape précédente pour débloquer celle-ci.",
  nextStepTitle: "Prochaine étape",
  activationModeRequired: "Choisissez un mode de signature avant d'enregistrer le brouillon.",
  activationModeTitle: "Comment valider le contrat",
  activationCoPresentAttest: "Signature sur place (attestation)",
  activationCoPresentDual: "Signature à deux (validation en ligne)",
  activationAsync: "Envoi à distance (recommandé pour la contrepartie distante)",
  activationModeDescAttest:
    "Vous activez seul en attestant que le représentant de B était présent ou mandaté sur place.",
  activationModeDescDual:
    "Vous lancez la signature, puis le dirigeant B confirme dans son portail.",
  activationModeDescAsync:
    "Envoi du projet à B, acceptation, puis visa du cabinet avant activation si requis.",
  cabinetVisaNone: "Sans visa cabinet",
  cabinetVisaOptionalAfter: "Visa cabinet possible plus tard",
  cabinetVisaRequired: "Visa cabinet obligatoire avant activation",
  activationPanelTitle: "Finaliser et activer",
  activationPanelLead:
    "Selon le mode choisi : activation sur place, validation de B, ou envoi pour acceptation.",
  coPresentAttestLabel: "Je confirme que le représentant de la partie B était présent ou mandaté sur place.",
  activateCoPresentButton: "Activer le contrat (signatures communes)",
  dualStartButton: "Demander la validation de la partie B",
  dualConfirmButton: "Je valide pour la partie B",
  requestCabinetVisaButton: "Demander un visa du cabinet",
  deliverablesTitle: "Contrat (aperçu et images)",
  deliverablesLead: "Aperçu HTML puis export JPEG après activation du contrat.",
  regenerateJpegButton: "Générer / mettre à jour les JPEG",
  deliverablesNeedActive: "Activez le contrat avant de générer les images.",
  deliverablesFailed: "Images non générées (moteur d'export indisponible ou contrat incomplet).",
  deliverablesDone: "Images à jour.",
  copyShareLinkButton: "Copier le lien public",
  openSharePage: "Page de partage",
  shareLinkCopied: "Lien copié dans le presse-papiers.",
  nextStepActionFinalize: "Aller à la finalisation",
  nextStepActionInvite: "Voir l'invitation",
  nextStepActionDocuments: "Voir les livrables",
  nextStepActionSignature: "Choisir le mode de signature",
  pendingCounterpartyHighlight:
    "En attente de la partie B. Relancez avec le lien dirigeant ou le panneau invitation ci-dessous.",
  shareWithCounterpartyButton: "Partager avec la contrepartie",
  shareWithCounterpartyDone: "Partagé avec la contrepartie le",
  shareWithCounterpartyLead:
    "La contrepartie verra le brouillon en lecture seule dans son espace Entreprise et partenariats.",
  incomingProposalsTitle: "Propositions entrantes",
  incomingProposalsLead: "Accords initiés par un partenaire, en attente de votre lecture ou réponse.",
  incomingProposalCta: "Voir la proposition",
  counterpartyLiveUpdateBanner: "Le partenaire met à jour la proposition. Aperçu rafraîchi automatiquement.",
  lineTypeMoney: "Montant (USD)",
  lineTypeInKindQuota: "Quota en nature",
  lineTypeDiscount: "Remise (%)",
  lineTypeCustomArticle: "Article personnalisé",
  customArticlesTitle: "Articles particuliers",
  addCustomArticle: "Ajouter un article",
  partyALabel: "Votre structure (partie A)",
  partyBLabel: "Entreprise partenaire (partie B)",
  partyBSearchPlaceholder: "Rechercher l'entreprise partenaire…",
  payerHint: "Qui paie le forfait convenu entre A et B (pas le cabinet).",
  sectorHint:
    "Secteur d'activité du contrat. Sert à l'aperçu et aux prestations types du domaine.",
  lineTypeInKindCredit: "Crédit de prestations (USD)",
  advantagesSectionTitle: "Lignes ponctuelles",
  mesProduitsTitle: "Mes produits",
  mesProduitsLead: "Offres de votre structure vers le partenaire : catalogue approuvé ou brouillon, plus lignes ponctuelles.",
  counterpartyProductsTitle: "Contreparties du partenaire",
  counterpartyProductsLead: "Ce que la contrepartie offre vers votre structure : catalogue approuvé et lignes ponctuelles B vers A.",
  counterpartyCatalogEmpty: "Aucune offre approuvée chez le partenaire, ou enregistrez d'abord le brouillon avec une contrepartie.",
  counterpartyCatalogNeedsDraft: "Enregistrez le brouillon pour afficher le catalogue approuvé de la contrepartie.",
  offeredByAuthorBadge: "Offert par votre structure",
  offeredByCounterpartyBadge: "Offert par le partenaire",
  adHocFromAuthorTitle: "Ligne ponctuelle depuis votre structure (A vers B)",
  adHocFromCounterpartyTitle: "Ligne ponctuelle pour le partenaire (B vers A)",
  counterpartyNoOwnerWarning:
    "Cette structure n'a pas encore de dirigeant sur le portail : la validation à distance par B sera impossible tant qu'il n'a pas revendiqué l'entreprise.",
  conventionsOwnerOnly: "Réservé au patron ou co-patron de la structure.",
  catalogEmptyCta: "Créez des offres dans votre dossier structure pour les réutiliser ici.",
  sectorPresetsEmptyCta: "Aucun modèle pour ce domaine : ajoutez des lignes personnalisées ci-dessous.",
  deliverablesRegenerating: "Génération des images en cours…",
  readOnSiteLink: "Lire sur le site",
  previewHtmlLink: "Aperçu HTML",
  sectorOfferingsTitle: "Prestations types du domaine",
  sectorOfferingsLead: "Modèles validés par le cabinet pour ce domaine.",
  orgCatalogTitle: "Catalogue (clic pour ajouter)",
  orgCatalogLead: "Offres enregistrées dans votre dossier structure. Un clic ajoute la ligne au contrat.",
  orgCatalogManageLink: "Gérer le catalogue",
  adHocWarning:
    "Ligne ponctuelle : bloquée à l'envoi. Enregistrez-la comme offre du catalogue puis soumettez-la au cabinet.",
  adHocAllowedCoPresent:
    "En signature sur place, vous pouvez ajouter des lignes ponctuelles sans passage catalogue.",
  afterSaveHint:
    "Enregistrez le brouillon, puis suivez les actions de finalisation ci-dessous.",
  sendBlockedAdHoc: "Envoi impossible : une ou plusieurs lignes ponctuelles ne sont pas validées juridiquement.",
  sendBlockedUnapproved:
    "Envoi impossible : une offre du catalogue n'est pas approuvée par le cabinet.",
  sendBlockedEmpty: "Ajoutez au moins une prestation avant d'envoyer.",
  offeringStatusDraft: "Brouillon",
  offeringStatusPending: "En attente cabinet",
  offeringStatusApproved: "Approuvée",
  offeringStatusRejected: "Refusée",
  offeringSubmitCabinet: "Soumettre au cabinet",
  catalogPageTitle: "Offres commerciales",
  catalogPageLead:
    "Libellés réutilisables dans un contrat entre structures. L'approbation cabinet valide le libellé, pas la création du contrat lui-même.",
  offeringApprovedUseInContract: "Utiliser dans un nouveau contrat",
  adminOfferingsTab: "Offres à valider",
  listHowItWorksTitle: "Comment ça marche",
  listHowItWorksLead: "Trois façons courantes de conclure un contrat entre employeurs.",
  listScenarioOnSiteTitle: "Sur place",
  listScenarioOnSiteBody:
    "Les deux dirigeants sont réunis : choisissez signature sur place ou à deux, puis activez.",
  listScenarioRemoteTitle: "À distance",
  listScenarioRemoteBody:
    "Envoi du projet à la partie B, acceptation dans le portail, visa cabinet si obligatoire.",
  listScenarioVisaTitle: "Visa cabinet",
  listScenarioVisaBody:
    "Le cabinet contrôle la cohérence juridique avant ou après activation, sans être partie au contrat.",
  invitePendingHint:
    "La partie B doit accepter dans le portail. Partagez le lien dirigeant si besoin.",
  counterpartyQuickCreateTitle: "Créer la structure partenaire",
  counterpartyQuickCreateLead:
    "Fiche minimale pour figurer comme partie B sur le contrat. Le dirigeant pourra rejoindre le portail plus tard.",
  counterpartyCompanyLabel: "Nom de l'entreprise",
  counterpartyRepLabel: "Nom du dirigeant RP",
  counterpartySectorLabel: "Secteur",
  counterpartyQuickCreateSubmit: "Créer et sélectionner",
  counterpartyCreateFailed: "Création refusée. Vérifiez les champs.",
  partyBRepresentativeLabel: "Représentant signataire partie B",
  requestScorpCertCheckbox: "Demander une certification / relecture juridique S·CORP. (après activation)",
  concludeActivateButton: "Signer pour les deux parties",
  concludeActivateDone: "Contrat actif. Les visuels JPEG sont en cours de génération.",
  duplicateButton: "Dupliquer ce contrat",
  quickStartApplied: "Modèle appliqué. Vérifiez la partie B puis le contenu.",
  activeAmendEnable: "Modifier ce contrat actif",
  activeAmendEnableFirst: "Activez le mode modification avant d'enregistrer.",
  activeAmendBanner: "Les modifications régénèrent automatiquement le JPEG officiel.",
  activeAmendSave: "Enregistrer les modifications",
  activeAmendSaved: "Modifications enregistrées et visuel mis à jour.",
} as const;

export const facadePortalCommisBordereau = {
  cardTitle: "Bordereau commis",
  cardText: "Récap hebdomadaire des présences commis d'office et montants barème DOJ.",
} as const;

export const facadePortalBoot = {
  bootLines: [
    `> ${brand.legalName.toUpperCase()} · TERMINAL INTERNE`,
    "> AUTH · SESSION CABINET",
    "> SECTEUR · PORTAIL · CHIFFREMENT ACTIF",
    "> CHARGEMENT · OUTILS DOSSIERS",
  ],
  reducedMotionLine: "Portail confidentiel · canal ouvert.",
  completeAnnouncement: "Portail disponible.",
} as const;

export const facadeAccount = {
  pageTitle: "Mon compte",
  kicker: "Espace personnel",
  portraitTitle: "Portrait",
  portraitHint:
    "Image affichée dans l’espace interne. URL, fichier ou collage (Ctrl+V dans la zone).",
  pasteZone: "Collez une image ici",
  urlLabel: "URL de l’image (HTTPS)",
  urlSave: "Enregistrer l’URL",
  pickFile: "Choisir un fichier",
  useDiscord: "Utiliser l’avatar Discord",
  identityTitle: "Identité cabinet",
  displayNameLabel: "Nom affiché",
  titleLabel: "Titre professionnel",
  phoneLabel: "Téléphone professionnel",
  bioLabel: "Présentation courte",
  saveProfile: "Enregistrer",
  discordTitle: "Discord",
  discordHint: "Connexion optionnelle en complément de votre identifiant cabinet.",
  discordLink: "Associer Discord",
  discordUnlink: "Dissocier Discord",
  discordLinked: "Compte associé :",
  discordNotLinked: "Aucun compte Discord associé.",
  discordUnlinkBlocked: "Définissez d'abord un mot de passe cabinet avant de dissocier Discord.",
  securityTitle: "Identifiants et connexion",
  loginUsernameLabel: "Identifiant cabinet",
  setUsernameHint: "Choisissez un identifiant et un mot de passe pour vous connecter sans Discord.",
  setUsernameSubmit: "Enregistrer l'identifiant",
  changePasswordTitle: "Changer le mot de passe",
  currentPasswordLabel: "Mot de passe actuel",
  newPasswordLabel: "Nouveau mot de passe",
  confirmPasswordLabel: "Confirmer",
  changePasswordSubmit: "Mettre à jour",
  patronPending:
    "Une ancienne demande de rattachement dirigeant est encore en attente de traitement par le cabinet.",
  accessTitle: "Accès",
  visitorHint: "Votre rôle visiteur limite certains outils.",
  onboardingLink: "Compléter ou suivre ma demande d’accès",
  requestPending: "Demande en cours d’examen.",
  requestApproved: "Dernière demande approuvée.",
  requestRejected: "Dernière demande refusée. Contactez le cabinet.",
} as const;

export const facadeCode = {
  searchHint:
    "Référence d’article ou mots-clés. Les résultats s’affichent dans la bibliothèque avec le texte intégral des articles.",
  searchPlaceholder: "Art. 3.1, mot-clé ou question…",
  searchSubmit: "Rechercher",
  quickSynthesis: "Synthèse rapide",
  seeAllResults: "Voir tous les résultats dans la bibliothèque",
  articlesFound: "articles trouvés",
  scopeAllLabel: "Toute la collection",
  showTechnicalRowsLabel: "Afficher les lignes techniques d'import",
  expandAll: "Tout déplier",
  collapseAll: "Tout replier",
  expandArticleLabel: "Afficher tout l'article (+{n} alinéas)",
  pinArticle: "Épingler",
  unpinArticle: "Retirer l'épingle",
  pinnedBarTitle: "Articles épinglés",
  copyCitation: "Copier la citation officielle",
  citationCopied: "Citation copiée.",
  citationCopyFailed: "Copie impossible.",
  simulateSentence: "Simuler la peine",
  addToMatter: "Ajouter à une affaire",
  openArticlePin: "Fiche · épingler au dossier",
  infractionBannerLabel: "Barème",
  infractionFineLabel: "Amende",
  infractionCustodyLabel: "Peine",
  addToMatterTitle: "Ajouter à la matrice pénale",
  addToMatterSearch: "Rechercher une affaire…",
  addToMatterDone: "Chef ajouté à l'affaire.",
  addToMatterFailed: "Ajout refusé (droits ou affaire).",
  dialogClose: "Fermer",
  neighborPrev: "← Article précédent",
  neighborNext: "Article suivant →",
  chapterNavTitle: "Sommaire",
  chapterNavLabel: "Chapitres du corpus",
  chapterNavOpen: "Sommaire par chapitres",
  chapterAll: "Tout le texte",
  askTitle: "Recherche juridique",
  askKicker: "Code",
  askIntro:
    "Synthèse indicative à partir des extraits du barème ci-dessous. Ce n’est pas un avis juridique.",
  askSources: "Articles sources",
  askExpandHint: "Déplier",
  askOpenArticle: "Ouvrir la fiche",
  askNeighborsPrev: "←",
  askNeighborsNext: "→",
  askReturnResults: "Retour aux résultats",
  askBack: "Retour bibliothèque",
  askDisclaimer:
    "Vérifier chaque article à la source avant toute décision sur le fond du dossier. Le cabinet ne garantit pas l’exhaustivité.",
} as const;

export const facadeLedger = {
  gateTitle: "Coffre du registre",
  gateLead: "Phrase de déverrouillage réservée aux collaborateurs habilités.",
  zacharyHint: "Tenir le registre à jour. Les entrées ne s'effacent pas.",
} as const;

export const facadeLedgerGate = {
  restrictedBanner: "ACCÈS RESTREINT · REGISTRE SCELLÉ",
  surveillanceLine: "Présence enregistrée · canal sous surveillance",
  watermark: "RESTREINT",
  banner: "Transmission chiffrée",
  statusLocked: "Canal verrouillé",
  title: "Accès registre",
  lead: "Saisir la phrase transmise hors bande. Toute tentative est journalisée.",
  keyLabel: "Phrase",
  submit: "Valider",
  cancel: "Annuler",
  incidentTitle: "INCIDENT SÉCURITÉ · REFUS",
  incidentBody: "Tentative non autorisée journalisée.",
  sealCaption: "Sceau reconnu",
  sealSkipHint: "Passer l'animation",
  reducedMotionLine: "Ouverture du registre",
  sealVerifying: "Vérification…",
  sealBridgeLine: "Sceau en cours de lecture",
  sealHudAssemble: "SCELLAGE // EN COURS",
  sealHudScan: "SCEAU LU // CONFORME",
  sealHudBreach: "LEVÉE DU SCEAU // REGISTRE",
  sealTelemetryLeft: "PHRASE VALIDÉE\nJOURNAL ACTIF\nCANAL SCELLÉ",
  sealTelemetryRight: "CHALEUR {temp} K\nSYNC ANNEAUX {sync}%\nREGISTRE OUVERT",
  lockCoffre: "Verrouiller le coffre",
} as const;

export const facadeAdminHosted = {
  pageTitle: "Fichiers hébergés",
  pageLead:
    "Images servies en lien public scorp.khalandras.eu (Discord, fiches dossier). Upload réservé au staff.",
  pasteZone: "Cliquez ici puis Ctrl+V ou déposez une image",
  pasteClickHint: "Le collage fonctionne partout sur la page, sauf dans les champs texte.",
  pasteNoImage: "Aucune image dans le presse-papiers.",
  pasteBusy: "Un envoi est déjà en cours, patientez.",
  pickFile: "Choisir un fichier",
  importUrl: "Importer depuis une URL",
  importUrlSubmit: "Importer",
  urlPlaceholder: "https://…",
  labelOptional: "Libellé (optionnel)",
  copyLink: "Copier le lien",
  copyLinkShort: "Lien",
  copyMarkdown: "Copier Markdown",
  copyMarkdownShort: "MD",
  copied: "Copié",
  delete: "Supprimer",
  deleteConfirm: "Supprimer ce fichier hébergé ?",
  saveLabel: "Enregistrer le libellé",
  emptyList: "Aucun fichier dans ce dossier.",
  uploading: "Envoi…",
  foldersTitle: "Dossiers",
  unclassified: "Non classé",
  newFolder: "Nouveau dossier",
  folderNamePlaceholder: "Nom du dossier",
  renameFolder: "Renommer",
  deleteFolder: "Supprimer le dossier",
  deleteFolderConfirm: "Supprimer ce dossier vide ?",
  folderManage: "Gérer ce dossier",
  close: "Fermer",
  moveTo: "Déplacer vers",
  move: "Déplacer",
  createFolder: "Créer",
  libraryTitle: "Bibliothèque",
  openImage: "Ouvrir",
  selectAssetHint: "Sélectionnez une image dans la grille.",
  detailTitle: "Détail",
  breadcrumbRoot: "Non classé",
  importDestPrefix: "Destination :",
  dragToFolderHint: "Glissez une image sur un dossier pour la déplacer.",
} as const;
