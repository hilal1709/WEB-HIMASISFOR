ALTER TABLE "Post" ADD COLUMN "editorial" JSONB;
ALTER TABLE "Event" ADD COLUMN "editorial" JSONB;

CREATE TABLE "WartaDraft" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "itemId" INTEGER,
    "value" JSONB NOT NULL,
    "revision" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "WartaDraft_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "WartaDraft_kind_itemId_key" ON "WartaDraft"("kind", "itemId");

CREATE TABLE "WartaMedia" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "bytes" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "WartaMedia_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "WartaMediaUse" (
    "mediaId" TEXT NOT NULL,
    "owner" TEXT NOT NULL,
    "visibleAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "WartaMediaUse_pkey" PRIMARY KEY ("mediaId", "owner"),
    CONSTRAINT "WartaMediaUse_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "WartaMedia"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "WartaMediaUse_owner_idx" ON "WartaMediaUse"("owner");
