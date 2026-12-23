-- prisma/migrations/<timestamp>_add_pastoral_group_slug/migration.sql
ALTER TABLE "pastorais" ADD COLUMN "slug" VARCHAR(120);

-- Backfill: imita generateSlug (minúsculas, sem acento, não-alfanumérico -> "-").
-- Colisão: a primeira (menor id) fica com o slug base; as outras ganham -2, -3...
WITH base AS (
  SELECT id,
    COALESCE(NULLIF(trim(both '-' from left(regexp_replace(
      lower(translate("nome",
        'ÁÀÂÃÄáàâãäÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÕÖóòôõöÚÙÛÜúùûüÇçÑñ',
        'AAAAAaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNn')),
      '[^a-z0-9]+', '-', 'g'), 110)), ''), 'pastoral') AS s
  FROM "pastorais"
), ranked AS (
  SELECT id, s, row_number() OVER (PARTITION BY s ORDER BY id) AS rn FROM base
)
UPDATE "pastorais" p
SET "slug" = CASE WHEN r.rn = 1 THEN r.s ELSE r.s || '-' || r.rn END
FROM ranked r
WHERE p.id = r.id;

ALTER TABLE "pastorais" ALTER COLUMN "slug" SET NOT NULL;
CREATE UNIQUE INDEX "pastorais_slug_key" ON "pastorais"("slug");