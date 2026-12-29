import { SCORP_CEF_HANDOFF_QUERY, SCORP_CEF_SESS_QUERY } from "@/lib/portal/scorp-cef-sess-constants";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

const WINDOW_NAME_PREFIX = "scorp_sess:";

/** Page 200 CEF : session en storage, navigation vers /portal?cef_handoff= (sans JWT en URL). */
export function buildCefHopHtml(
  entryAbsoluteUrl: string,
  sessionJwt: string,
  handoffCode: string,
): string {
  const url = escapeHtml(entryAbsoluteUrl);
  const urlJson = JSON.stringify(entryAbsoluteUrl);
  const sessKey = JSON.stringify(SCORP_CEF_SESS_QUERY);
  const tokenJson = JSON.stringify(sessionJwt);
  const namePrefix = JSON.stringify(WINDOW_NAME_PREFIX);
  const handoffAttr = escapeHtml(handoffCode.trim());
  return `<!DOCTYPE html>
<html lang="fr" style="background:#030405">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta http-equiv="refresh" content="2;url=${url}">
  <title>Portail S·CORP</title>
  <style>
    html,body{min-height:100%;background:#030405}
    body{font-family:system-ui,sans-serif;color:#e8e4dc;margin:0;padding:2rem;text-align:center}
    a{color:#c9a962}
    .hint{font-size:0.85rem;color:#9a958c;margin-top:1rem}
    #scorp-hop-status{font-size:0.85rem;color:#c9a962;margin-top:1rem}
  </style>
</head>
<body>
  <p>Ouverture du portail…</p>
  <p class="hint">Chargement en jeu (10–20 s possible). Ne ferme pas la tablette.</p>
  <p id="scorp-hop-status" role="status" aria-live="polite"></p>
  <p><a id="scorp-hop-link" href="${url}">Continuer si l'écran reste vide</a></p>
  <form id="scorp-hop-get" method="get" action="/portal" style="display:none">
    <input type="hidden" name="${SCORP_CEF_HANDOFF_QUERY}" value="${handoffAttr}">
  </form>
  <script>
  (function(){
    var dest=${urlJson};
    var token=${tokenJson};
    var statusEl=document.getElementById("scorp-hop-status");
    function note(msg){
      if(statusEl) statusEl.textContent=msg;
    }
    function hopAck(step){
      var u="/api/portal/login/cef/hop-ack?step="+encodeURIComponent(step);
      try{
        if(typeof navigator!=="undefined"&&navigator.sendBeacon){
          navigator.sendBeacon(u);
          return;
        }
      }catch(e1){}
      try{
        fetch(u,{method:"GET",keepalive:true,credentials:"same-origin"}).catch(function(){});
      }catch(e2){}
    }
    function stillOnHop(){
      return /\\/api\\/portal\\/login\\/cef\\/?$/i.test(location.pathname);
    }
    function persistToken(){
      if(!token) return;
      try{
        sessionStorage.setItem(${sessKey}, token);
      }catch(e){
        note("Session locale indisponible, le cookie tablette doit suffire.");
      }
      try{
        if(token.length<4000) window.name=${namePrefix}+token;
      }catch(e2){}
    }
    function goReplace(){
      hopAck("replace");
      var err=null;
      try{ location.replace(dest); }
      catch(e){ err=(e&&e.message)?e.message:"replace refusé"; }
      if(err) note("Navigation: "+err);
    }
    hopAck("init");
    persistToken();
    goReplace();
    setTimeout(function(){
      if(!stillOnHop()) return;
      hopAck("fallback-href");
      try{ location.href=dest; }
      catch(e){ note("Reprise href: "+((e&&e.message)||"échec")); }
    }, 450);
    setTimeout(function(){
      if(!stillOnHop()) return;
      hopAck("fallback-form");
      var form=document.getElementById("scorp-hop-get");
      if(form){ form.submit(); return; }
      note("Formulaire de repli indisponible.");
    }, 1200);
    setTimeout(function(){
      if(!stillOnHop()) return;
      hopAck("stuck");
      note("Navigation bloquée en jeu. Clique sur Continuer ci-dessus.");
    }, 3500);
  })();
  </script>
</body>
</html>`;
}