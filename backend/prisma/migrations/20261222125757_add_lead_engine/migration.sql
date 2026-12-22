-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('unverified', 'risky', 'verified');

-- CreateEnum
CREATE TYPE "LeadStatus" AS ENUM ('new', 'saved', 'contacted', 'archived');

-- CreateEnum
CREATE TYPE "JobStatus" AS ENUM ('queued', 'running', 'completed', 'failed', 'cancelled');

-- CreateEnum
CREATE TYPE "JobStage" AS ENUM ('places', 'crawl', 'enrich', 'verify');

-- CreateEnum
CREATE TYPE "ScoreMethod" AS ENUM ('deterministic', 'hybrid');

-- CreateTable
CREATE TABLE "Lead" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "company" TEXT NOT NULL,
    "industry" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "website" TEXT,
    "employeeRange" TEXT,
    "rating" DOUBLE PRECISION,
    "reviewCount" INTEGER,
    "contactName" TEXT,
    "contactRole" TEXT,
    "contactType" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "countryCode" TEXT,
    "whatsappName" TEXT,
    "addressLine1" TEXT,
    "addressLine2" TEXT,
    "city" TEXT,
    "province" TEXT,
    "zip" TEXT,
    "country" TEXT,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "signals" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "sourceUrls" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "status" "LeadStatus" NOT NULL DEFAULT 'new',
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'unverified',
    "emailStatusLabel" TEXT NOT NULL DEFAULT 'Not checked',
    "mxValid" BOOLEAN,
    "verificationDate" TIMESTAMP(3),
    "aiScore" INTEGER NOT NULL DEFAULT 0,
    "aiSummary" TEXT,
    "scoreBreakdown" JSONB,
    "scoreMethod" "ScoreMethod",
    "scoredAt" TIMESTAMP(3),
    "dedupeKey" TEXT NOT NULL,
    "normalizedCompany" TEXT NOT NULL,
    "normalizedCity" TEXT,
    "normalizedDomain" TEXT,
    "normalizedEmail" TEXT,
    "normalizedPhone" TEXT,
    "discoveredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Lead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SearchJob" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "location" TEXT NOT NULL,
    "industry" TEXT NOT NULL,
    "status" "JobStatus" NOT NULL DEFAULT 'queued',
    "currentStage" "JobStage",
    "progress" INTEGER NOT NULL DEFAULT 0,
    "totalFound" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SearchJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SearchJobLead" (
    "searchJobId" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "isNew" BOOLEAN NOT NULL,

    CONSTRAINT "SearchJobLead_pkey" PRIMARY KEY ("searchJobId","leadId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Lead_dedupeKey_key" ON "Lead"("dedupeKey");

-- CreateIndex
CREATE INDEX "Lead_userId_aiScore_idx" ON "Lead"("userId", "aiScore");

-- CreateIndex
CREATE INDEX "Lead_normalizedDomain_idx" ON "Lead"("normalizedDomain");

-- CreateIndex
CREATE INDEX "Lead_normalizedEmail_idx" ON "Lead"("normalizedEmail");

-- CreateIndex
CREATE INDEX "Lead_normalizedPhone_idx" ON "Lead"("normalizedPhone");

-- CreateIndex
CREATE INDEX "Lead_normalizedCompany_normalizedCity_idx" ON "Lead"("normalizedCompany", "normalizedCity");

-- CreateIndex
CREATE INDEX "SearchJob_userId_createdAt_idx" ON "SearchJob"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "SearchJobLead_leadId_idx" ON "SearchJobLead"("leadId");

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SearchJob" ADD CONSTRAINT "SearchJob_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SearchJobLead" ADD CONSTRAINT "SearchJobLead_searchJobId_fkey" FOREIGN KEY ("searchJobId") REFERENCES "SearchJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SearchJobLead" ADD CONSTRAINT "SearchJobLead_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Range checks (added by hand: Prisma schema cannot declare CHECK constraints)
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_aiScore_range_check" CHECK ("aiScore" BETWEEN 0 AND 100);

ALTER TABLE "SearchJob" ADD CONSTRAINT "SearchJob_progress_range_check" CHECK ("progress" BETWEEN 0 AND 100);
