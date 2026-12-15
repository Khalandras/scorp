-- CreateEnum
CREATE TYPE "OrgServiceOfferingLineType" AS ENUM ('money', 'discount', 'in_kind_quota', 'in_kind_credit', 'custom_article');

-- AlterTable
ALTER TABLE "OrgServiceOffering" ADD COLUMN "lineType" "OrgServiceOfferingLineType" NOT NULL DEFAULT 'money',
ADD COLUMN "termsJson" JSONB;
