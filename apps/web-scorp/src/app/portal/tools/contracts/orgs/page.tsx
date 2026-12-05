import { redirect } from "next/navigation";

export default function EmployerOrgsLegacyRedirect() {
  redirect("/portal/tools/contracts?create=1");
}