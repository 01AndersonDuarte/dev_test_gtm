-- Existing accounts must be migrated explicitly: the reference requires name and CPF.
ALTER TABLE "User" RENAME TO "users";
ALTER TABLE "users" RENAME COLUMN "passwordHash" TO "password";
ALTER TABLE "users" ADD COLUMN "name" TEXT NOT NULL,
                    ADD COLUMN "cpf" TEXT NOT NULL,
                    ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "users" ALTER COLUMN "updatedAt" DROP DEFAULT;
ALTER TABLE "users" RENAME CONSTRAINT "User_pkey" TO "users_pkey";
ALTER INDEX "User_email_key" RENAME TO "users_email_key";
CREATE UNIQUE INDEX "users_cpf_key" ON "users"("cpf");
CREATE TABLE "wallets" (
    "id" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "balance" INTEGER NOT NULL DEFAULT 0,
    "userId" UUID NOT NULL,
    CONSTRAINT "wallets_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "wallets_userId_key" ON "wallets"("userId");
ALTER TABLE "wallets" ADD CONSTRAINT "wallets_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
