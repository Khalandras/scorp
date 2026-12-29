import {
  legacyKingstonAuthCookieNames,
  legacySeocorpAuthCookieNames,
  scorpSessionCookieNameCandidates,
} from "@/lib/scorp-auth-cookies";

const WINDOW_NAME_PREFIX = "scorp_sess:";

/** Noms session à tenter côté document.cookie (CEF tablette : souvent non httpOnly). */
export function scorpSessionCookieNamesForClientClear(): string[] {
  const names = new Set<string>();
  for (const secure of [true, false]) {
    for (const name of scorpSessionCookieNameCandidates(secure)) {
      names.add(name);
    }
  }
  for (const name of legacyKingstonAuthCookieNames) {
    if (name.includes("session-token")) names.add(name);
  }
  for (const name of legacySeocorpAuthCookieNames) {
    if (name.includes("session-token")) names.add(name);
  }
  return [...names];
}

const COOKIE_ATTR_VARIANTS = [
  "Secure; SameSite=None; Partitioned",
  "Secure; SameSite=None",
  "Secure; SameSite=Lax",
  "Secure",
  "",
];

export function clearScorpCefClientCookies(): void {
  if (typeof document === "undefined") return;
  const names = scorpSessionCookieNamesForClientClear();
  for (const name of names) {
    for (const attrs of COOKIE_ATTR_VARIANTS) {
      const suffix = attrs ? `; ${attrs}` : "";
      document.cookie = `${name}=; Max-Age=0; Path=/${suffix}`;
    }
  }
  try {
    if (typeof window !== "undefined" && window.name.startsWith(WINDOW_NAME_PREFIX)) {
      window.name = "";
    }
  } catch {
    /* ignore */
  }
}

/** Script inline pour pages HTML reset / bridge (sans bundle client). */
export function scorpCefClientCookieClearInlineScript(): string {
  const namesLit = JSON.stringify(scorpSessionCookieNamesForClientClear());
  const variantsLit = JSON.stringify(COOKIE_ATTR_VARIANTS);
  const prefixLit = JSON.stringify(WINDOW_NAME_PREFIX);
  return `(function(){
  var names=${namesLit};
  var variants=${variantsLit};
  var prefix=${prefixLit};
  for(var i=0;i<names.length;i++){
    for(var j=0;j<variants.length;j++){
      var suffix=variants[j]?"; "+variants[j]:"";
      document.cookie=names[i]+"=; Max-Age=0; Path=/"+suffix;
    }
  }
  try{
    if(window.name&&window.name.indexOf(prefix)===0)window.name="";
  }catch(e){}
})();`;
}