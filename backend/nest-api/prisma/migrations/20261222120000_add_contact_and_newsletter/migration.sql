-- CreateTable
CREATE TABLE "mensagens_contato" (
    "id" CHAR(36) NOT NULL,
    "nome" VARCHAR(150) NOT NULL,
    "email" VARCHAR(180) NOT NULL,
    "mensagem" VARCHAR(2000) NOT NULL,
    "lida_em" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mensagens_contato_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inscritos_newsletter" (
    "id" CHAR(36) NOT NULL,
    "email" VARCHAR(180) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inscritos_newsletter_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_mensagens_created_at" ON "mensagens_contato"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_newsletter_email" ON "inscritos_newsletter"("email");
