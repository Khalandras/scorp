import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function normalizePlate(plate: string): string {
  return plate.replace(/\s+/g, "").toUpperCase();
}

import { randomMatterNumber } from "@/lib/matter/allocate-matter-number";

/** @deprecated Préférer allocateMatterNumber en transaction */
export function matterNumber(): string {
  return randomMatterNumber();
}
