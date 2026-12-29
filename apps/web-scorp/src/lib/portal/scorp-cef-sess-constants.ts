export const SCORP_CEF_SESS_QUERY = "scorp_sess";
export const SCORP_CEF_SESS_HEADER = "x-scorp-sess-jwt";
/** Code handoff court (login CEF) à la place du JWT complet dans l’URL du portail. */
export const SCORP_CEF_HANDOFF_QUERY = "cef_handoff";
export const SCORP_CEF_HANDOFF_HEADER = "x-scorp-cef-handoff";
/** Entrée portail tablette : handoff dans le path (résiste aux 303 CEF). */
export const SCORP_CEF_ENTRY_PREFIX = "/portal/cef-entry";