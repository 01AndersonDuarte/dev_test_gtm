import type { Prisma } from '../../generated/prisma/client.js';

export async function lockRental(
  tx: Prisma.TransactionClient,
  userId: string,
  movieId: string,
) {
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${userId + ':' + movieId}, 0))::text`;
}
