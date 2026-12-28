import { randomBytes } from "node:crypto";
import type { ContractPayload } from "@/lib/contracts/types";
import { z } from "zod";

export const EMPLOYEE_INVITE_TTL_DAYS = 30;

export function newEmployeeInviteToken(): string {
  return randomBytes(32).toString("base64url");
}

export function employeeInviteExpiry(from = new Date()): Date {
  const d = new Date(from);
  d.setDate(d.getDate() + EMPLOYEE_INVITE_TTL_DAYS);
  return d;
}

export function isEmployeeInviteActive(expiresAt: Date | null | undefined, now = new Date()): boolean {
  if (!expiresAt) return false;
  return expiresAt.getTime() > now.getTime();
}

export const employeeInviteBodySchema = z.object({
  civility: z.string().min(1).max(32),
  fullName: z.string().min(2).max(120),
  phoneRp: z.string().max(64).optional(),
  birthDate: z.string().max(32).optional(),
  ibanPersonal: z.string().max(32).optional(),
});

export function mergeEmployeeFromInvite(
  payload: ContractPayload,
  body: z.infer<typeof employeeInviteBodySchema>,
): ContractPayload {
  return {
    ...payload,
    employee: {
      ...payload.employee,
      civility: body.civility,
      fullName: body.fullName,
      phoneRp: body.phoneRp?.trim() || payload.employee.phoneRp,
      birthDate: body.birthDate?.trim() || payload.employee.birthDate,
      ibanPersonal: body.ibanPersonal?.trim() || payload.employee.ibanPersonal,
    },
  };
}