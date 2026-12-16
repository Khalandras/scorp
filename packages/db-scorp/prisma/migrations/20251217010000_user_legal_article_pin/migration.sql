-- CreateTable
CREATE TABLE "UserLegalArticlePin" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "legalArticleId" TEXT NOT NULL,
    "corpusKey" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserLegalArticlePin_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserLegalArticlePin_userId_legalArticleId_key" ON "UserLegalArticlePin"("userId", "legalArticleId");

-- CreateIndex
CREATE INDEX "UserLegalArticlePin_userId_corpusKey_idx" ON "UserLegalArticlePin"("userId", "corpusKey");

-- AddForeignKey
ALTER TABLE "UserLegalArticlePin" ADD CONSTRAINT "UserLegalArticlePin_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserLegalArticlePin" ADD CONSTRAINT "UserLegalArticlePin_legalArticleId_fkey" FOREIGN KEY ("legalArticleId") REFERENCES "LegalArticle"("id") ON DELETE CASCADE ON UPDATE CASCADE;
