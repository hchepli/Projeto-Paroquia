-- AlterTable
ALTER TABLE "usuarios" ADD COLUMN     "senha_alterada_em" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "tokens_recuperacao_senha" (
    "id" CHAR(36) NOT NULL,
    "usuario_id" CHAR(36) NOT NULL,
    "token_hash" VARCHAR(64) NOT NULL,
    "expira_em" TIMESTAMP(3) NOT NULL,
    "usado_em" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tokens_recuperacao_senha_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "convites_coordenador" (
    "id" CHAR(36) NOT NULL,
    "pastoral_id" INTEGER NOT NULL,
    "email" VARCHAR(180),
    "token_hash" VARCHAR(64) NOT NULL,
    "expira_em" TIMESTAMP(3) NOT NULL,
    "usado_em" TIMESTAMP(3),
    "revogado_em" TIMESTAMP(3),
    "criado_por_id" CHAR(36) NOT NULL,
    "usuario_aceito_id" CHAR(36),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "convites_coordenador_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "uq_token_recuperacao_hash" ON "tokens_recuperacao_senha"("token_hash");

-- CreateIndex
CREATE INDEX "idx_tokens_recuperacao_usuario" ON "tokens_recuperacao_senha"("usuario_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_convite_token_hash" ON "convites_coordenador"("token_hash");

-- CreateIndex
CREATE INDEX "idx_convites_created_at" ON "convites_coordenador"("created_at");

-- AddForeignKey
ALTER TABLE "tokens_recuperacao_senha" ADD CONSTRAINT "tokens_recuperacao_senha_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "convites_coordenador" ADD CONSTRAINT "convites_coordenador_pastoral_id_fkey" FOREIGN KEY ("pastoral_id") REFERENCES "pastorais"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "convites_coordenador" ADD CONSTRAINT "convites_coordenador_criado_por_id_fkey" FOREIGN KEY ("criado_por_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "convites_coordenador" ADD CONSTRAINT "convites_coordenador_usuario_aceito_id_fkey" FOREIGN KEY ("usuario_aceito_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;