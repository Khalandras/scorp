import { SCORP_CEF_SESS_QUERY } from "@/lib/portal/scorp-cef-sess-constants";
import { scorpCefClientCookieClearInlineScript } from "@/lib/portal/scorp-cef-client-cookie-clear";
import { SCORP_LOGOUT_AT_KEY } from "@/lib/portal/scorp-logout-constants";
import { PORTAL_RECENTS_KEY } from "@/lib/portal/portal-recents";

export function buildScorpResetSessionHtml(nextUrl: string): string {
  const nextLit = JSON.stringify(nextUrl);
  const keys = JSON.stringify([
    SCORP_CEF_SESS_QUERY,
    PORTAL_RECENTS_KEY,
    "portal_nav_collapsed",
    SCORP_LOGOUT_AT_KEY,
  ]);
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <title>Session</title>
  <style>body{font-family:system-ui;background:#0a0a0a;color:#e8e4dc;padding:2rem;text-align:center}</style>
</head>
<body>
  <p>Réinitialisation de la session…</p>
  <script>
(function(){
  var keys=${keys};
  try{
    for(var i=0;i<keys.length;i++) sessionStorage.removeItem(keys[i]);
    localStorage.removeItem(${JSON.stringify(SCORP_CEF_SESS_QUERY)});
  }catch(e){}
  ${scorpCefClientCookieClearInlineScript()}
  location.replace(${nextLit});
})();
  </script>
</body>
</html>`;
}