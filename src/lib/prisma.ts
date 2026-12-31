import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

/**
 * PostgreSQL Row-Level Security (RLS) transaction helper.
 * When DATABASE_URL uses PostgreSQL, sets `app.current_tenant_id` and `app.is_platform_admin`
 * locally inside the transaction so `prisma/rls_policies.sql` enforces DB-level tenant isolation.
 * On SQLite pilot, executes directly without Postgres-only SET LOCAL syntax.
 */
export async function withTenantRls<T>(
  tenantId: string,
  isPlatformAdmin: boolean,
  fn: (tx: Omit<PrismaClient, "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends">) => Promise<T>
): Promise<T> {
  const isPostgres = (process.env.DATABASE_URL || "").startsWith("postgres");
  if (!isPostgres) {
    return prisma.$transaction(fn);
  }
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.current_tenant_id', ${tenantId}, true)`;
    await tx.$executeRaw`SELECT set_config('app.is_platform_admin', ${isPlatformAdmin ? "true" : "false"}, true)`;
    return fn(tx);
  });
}
