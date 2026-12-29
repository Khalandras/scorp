"use client";

import { useState } from "react";

type Props = {
  label: string;
};

/** Feedback visuel au submit sans empêcher le POST natif du formulaire. */
export function CefTabletLoginSubmitButton({ label }: Props) {
  const [pending, setPending] = useState(false);

  return (
    <button
      type="submit"
      className={
        pending
          ? "cef-tablet-login__submit cef-tablet-login__submit--pending"
          : "cef-tablet-login__submit"
      }
      onClick={() => setPending(true)}
      aria-busy={pending}
    >
      {pending ? "Connexion en cours…" : label}
    </button>
  );
}