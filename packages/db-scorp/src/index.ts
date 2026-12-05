import { PrismaClient } from "../generated/client";

const globalForPrisma = globalThis as unknown as { scorpPrisma: PrismaClient | undefined };

export const scorpDb =
  globalForPrisma.scorpPrisma ??
  new PrismaClient({
    datasources: {
      db: {
        url:
          process.env.SCORP_DATABASE_URL ??
          process.env.KINGSTON_DATABASE_URL ??
          process.env.DATABASE_URL,
      },
    },
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.scorpPrisma = scorpDb;
}
export * from "../generated/client";