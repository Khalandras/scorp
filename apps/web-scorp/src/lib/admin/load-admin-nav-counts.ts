import {
  InterOrgAgreementStatus,
  InterOrgCabinetVisaStatus,
  OrgServiceOfferingApprovalStatus,
  RequestStatus,
  scorpDb,
} from "@khalandras/db-scorp";

export type AdminNavCounts = {
  pendingAccessRequests: number;
  pendingPatronRequests: number;
  pendingB2bItems: number;
  totalUsers: number;
};

export async function loadAdminNavCounts(): Promise<AdminNavCounts> {
  const [
    pendingAccessRequests,
    pendingPatronRequests,
    pendingB2bAgreements,
    pendingOfferings,
    totalUsers,
  ] = await Promise.all([
      scorpDb.accessRequest.count({ where: { status: RequestStatus.PENDING } }),
      scorpDb.patronAttachmentRequest.count({ where: { status: RequestStatus.PENDING } }),
      scorpDb.interOrgAgreement.count({
        where: {
          OR: [
            { status: InterOrgAgreementStatus.PENDING_CABINET },
            {
              status: InterOrgAgreementStatus.ACTIVE,
              cabinetVisaStatus: InterOrgCabinetVisaStatus.PENDING,
            },
          ],
        },
      }),
      scorpDb.orgServiceOffering.count({
        where: { approvalStatus: OrgServiceOfferingApprovalStatus.PENDING_CABINET },
      }),
      scorpDb.user.count(),
    ]);

  return {
    pendingAccessRequests,
    pendingPatronRequests,
    pendingB2bItems: pendingB2bAgreements + pendingOfferings,
    totalUsers,
  };
}