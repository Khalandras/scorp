"use client";

import { useState } from "react";
import { readCefSessFromSessionStorage } from "@/lib/portal/cef-sess-client";
import { SCORP_CEF_SESS_QUERY } from "@/lib/portal/scorp-cef-sess-constants";

/** Champ hidden pour les server actions (CEF ne joint pas les cookies HttpOnly). */
export function ScorpCefSessHiddenField() {
  const [sess] = useState(() => readCefSessFromSessionStorage());

  if (!sess) return null;
  return <input type="hidden" name={SCORP_CEF_SESS_QUERY} value={sess} readOnly />;
}