import { notFound } from "next/navigation";
import { payloadFromJson } from "@/lib/contracts/contract-db";
import { isEmployeeInviteActive } from "@/lib/contracts/employee-invite";
import { EmployeeInviteCompleteForm } from "@/components/portal/contracts/EmployeeInviteCompleteForm";
import { scorpDb } from "@khalandras/db-scorp";

type Props = { params: Promise<{ token: string }> };

export const metadata = {
  robots: { index: false, follow: false },
  title: "Coordonnées salarié · S·CORP",
};

export default async function EmployeeInviteCompletePage({ params }: Props) {
  const { token } = await params;
  if (!token || token.length < 16) notFound();

  const contract = await scorpDb.employmentContract.findFirst({
    where: { employeeInviteToken: token },
  });
  if (
    !contract ||
    contract.status !== "DRAFT" ||
    !isEmployeeInviteActive(contract.employeeInviteExpiresAt)
  ) {
    notFound();
  }

  const payload = payloadFromJson(contract.payloadJson);

  return (
    <main className="mx-auto max-w-lg px-4 py-10 space-y-6 text-neutral-900">
      <header className="space-y-1 border-b border-neutral-200 pb-4">
        <p className="text-xs uppercase tracking-widest text-amber-800">S·CORP · embauche</p>
        <h1 className="text-xl font-semibold">{payload.employer.tradeName ?? payload.employer.legalName}</h1>
        <p className="text-sm text-neutral-600">{payload.contract.jobTitle}</p>
      </header>
      <EmployeeInviteCompleteForm
        token={token}
        initialCivility={payload.employee.civility}
        initialFullName={payload.employee.fullName}
      />
    </main>
  );
}