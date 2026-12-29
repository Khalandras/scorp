import { facadeGate } from "@/content/facade";

type Props = {
  showFooter?: boolean;
  className?: string;
};

/** Consigne cabinet affichage terminal tablette (login CEF). */
export function CefTabletProcedureNote({ showFooter = false, className = "" }: Props) {
  return (
    <aside className={`cef-tablet-login__procedure ${className}`.trim()} role="note">
      <strong>{facadeGate.loginTabletProcedureTitle}</strong>
      <p className="m-0">{facadeGate.loginTabletProcedureBody}</p>
      {showFooter ? (
        <p className="cef-tablet-login__procedure-footer m-0">{facadeGate.loginTabletProcedureFooter}</p>
      ) : null}
    </aside>
  );
}