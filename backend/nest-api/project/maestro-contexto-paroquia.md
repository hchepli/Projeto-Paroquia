# MAESTRO — Índice de Contexto do Projeto Paroquial

> Primeiro arquivo a abrir em toda conversa. Resume o que já está decidido
> e aponta QUAL outro arquivo abrir (só ele) quando surgir dúvida específica.
> Se este maestro e um arquivo de origem conflitarem, o de origem vence,
> mas o conflito deve ser sinalizado para atualizar o maestro.
> Última revisão: 19/12/2026 (antes do Dia 0 do roadmap-next-web-api).

---

## 1. Repositório, branches e stack

- **Monorepo:** `hchepli/Projeto-Paroquia`
  - `backend/nest-api` — NestJS
  - `frontend/next-admin` — painel admin (Next.js)
  - `frontend/next-web` — site público (Next.js)
- **Branches:** `dev` = trabalho; `main` = produção. Um PR por Dia, CI verde.
- **Banco real:** PostgreSQL via Prisma. **A verdade é o `schema.prisma`.**
- **`schema_modelagem_mysql.sql` está DESATUALIZADO** (só referência visual).
  Diferenças conhecidas: Schedule com `pastoral_id` NOT NULL; Volunteer com
  `pastoral_id`; Pastoral com `default_role`; tabelas `missa_templates` e
  `missa_template_skips`; Mass com `generated_from_template_id` e
  `template_occurrence_at`; AuditLog com `rotulo`; unique
  (evento, contato) em confirmações de presença. Não usar o .sql para decidir nada.
- **Convenções de trabalho:** relatório/plano ANTES de alterar; pedir os
  arquivos reais; código como texto com o caminho; PowerShell (`curl.exe`,
  função `dc`, logs com `--since`); commits `verbo(repo): frase`; arquivos em LF;
  uma etapa por vez; decisão em aberto = prós/contras e AGUARDAR.

---

## 2. Entidades e endpoints

Nomes de endpoint em inglês; modelos Prisma em inglês mapeados para tabelas em português.

| Entidade | Endpoint | Tabela | RF / RN | UC |
|---|---|---|---|---|
| Usuário / Cargo / Permissão | `/users`, `/roles` | `usuarios`, `cargos`, `permissoes` | RF001-005, RN004-006 | UC001-007 |
| Voluntário (1:N com Pastoral) | `/volunteers` | `voluntarios` | RF006, RN009 | UC008-010 |
| Pastoral | `/pastoral-groups` | `pastorais` | RF019, RN006 | UC033-034 |
| Missa + Missa Recorrente | `/masses` | `missas`, `missa_templates`, `missa_template_skips` | RF009, RF011, RN002 | UC011-014 |
| Evento | `/events` | `eventos` | RF010-012, RN002-003, RN012 | UC015-019 |
| Pastorais em Missa/Evento (N:N) | dentro de masses/events | `missa_pastorais`, `evento_pastorais` | RN017 | — |
| Escala + atribuições | `/schedules` | `escalas`, `escala_atribuicoes` | RF007-008, RN007-008, RN016 | UC020-023 |
| Garantir Presença | `/attendance-confirmations` | `confirmacoes_presenca` | RF012, RN012 | UC035-036 |
| Aviso (no back: Announcement) | `/announcements` | `comunicados` | RF013 | UC024-026 |
| Categoria | (usada por eventos e avisos) | `categorias` | — | — |
| Álbum / Foto | `/albums`, `/photos` | `albuns`, `fotos` | RF014-017, RN003, RN010 | UC027-030 |
| Sacramento | `/sacraments` | `sacramentos` | RF018 | UC031-032 |
| Calendário | `/calendar` (inclui PDF, só admin) | — | RF011 | — |
| Auditoria | interceptor global + `@Auditable` | `logs_auditoria` | RNF011 | — |
| Storage de imagens | `StorageService` (Cloudinary; R2 suportado) | — | RNF008 | — |
| Contatos / Sobre Nós | — | sem tabela (hardcoded no web) | RF023, RN011 | UC037 |
| Doações / Campanhas | — | não existe (Fase 2) | RF020-022, RN013 | — |
| Área do Paroquiano | — | não existe (Fase 4) | RF024, RN014 | — |

**Schema que muda no Dia 0 (ainda NÃO aplicado):** `PastoralGroup.slug`,
`Event.coverUrl`, `Event.faq` (Json?). Depois do PR, mover esta nota para a tabela acima.

---

## 3. Onde olhar quando tiver dúvida

| Dúvida sobre... | Abrir |
|---|---|
| Tabela, coluna, tipo, FK, constraint | `schema.prisma` (colar do repo; não confiar no .sql) |
| MVP ou fase futura | Seção 7 deste maestro; depois `Requisitos_e_Regras_de_Negocio` |
| Fluxo passo a passo ("o que acontece ao remover X") | `casos-de-uso-sistema-paroquial.md` |
| Permissão por cargo | Seção 5 deste maestro; depois `Requisitos_e_Regras_de_Negocio` |
| O que cada página pública mostra | `contexto-projeto-paroquia.md` |
| Produção / VPS / deploy | `roadmap-producao-vps.md` |
| Ligação do site público com a API | `roadmap-next-web-api.md` |
| Código real (controller, service, DTO) | Perguntar ao usuário; ele cola o arquivo |

---

## 4. Regras de negócio (cheat sheet)

- **RN002** Missa e Evento são entidades separadas; vínculo opcional.
- **RN003** Álbum avulso ou vinculado a Evento.
- **RN006** Coordenador de Pastoral tem exatamente 1 Pastoral.
- **RN007** Escala vincula a Missa OU Evento (validado em SERVICE, sem CHECK no banco).
- **RN008** Relatório de Escala: Admin Geral/Secretaria veem tudo; Coordenador só a própria pastoral.
- **RN009** Voluntário não é usuário.
- **RN010** 1 Foto em 1 Álbum; capa única validada em SERVICE.
- **RN011** Contatos/Sobre Nós hardcoded.
- **RN012** Garantir Presença é só informativo.
- **RN013/RN014** Doações (Fase 2) e Área do Paroquiano (Fase 4) fora do escopo.
- **RN016** Excluir Missa/Evento com Escala exige aviso + confirmação extra (cascata).
- **RN017 (EM PRODUÇÃO no schema)** Missa/Evento têm várias Pastorais (N:N); Coordenador só escala se sua Pastoral estiver entre as vinculadas. Schedule tem `pastoralGroupId` obrigatório e unique por (Missa|Evento + Pastoral).

**Propostas de RN nova (formalizar no documento de RN; números sugeridos):**
- **RN018 — Convite de Coordenador:** Padre/Secretaria escolhe a Pastoral e gera link individual, de uso único e com validade (prazo a definir); o coordenador informa nome, e-mail e senha. Pendente: definir qual cargo o padre usa no sistema.
- **RN019 — PDF do Calendário:** contém só a programação (sem nomes escalados); gerado apenas pelo admin; sem opção no next-web. (Já implementado; falta formalizar a RN e confirmar quais cargos geram.)
- **RN020 — Capa do Evento:** `coverUrl` do evento tem prioridade; se vazio, usa a capa do álbum vinculado (o mais antigo por `createdAt` com capa); se nada, o web usa imagem padrão. Resolvida no service, nada gravado. (Decidida no Dia 0, ainda não implementada.)

---

## 5. Cargos e permissões

- **Admin Geral:** acesso total.
- **Secretaria:** comunicados/avisos, eventos, missas, calendário, sacramentos, galeria; escalas (UC020-023); sem gestão de usuários.
- **Coordenador de Pastoral:** restrito à própria Pastoral (conteúdo, voluntários e escalas). RN006.
- **Visitante:** site público, sem login.
- **Em aberto:** qual cargo o padre usa no sistema (ligado à RN018).

---

## 6. Fora do MVP atual (não implementar sem confirmar)

- Doações / Campanhas (Fase 2) — começar por levantamento com o padre (etapa 7).
- Área do paroquiano e cadastro público (Fase 4).
- 2FA no login (fase futura; MVP é login simples).
- Newsletter e formulário de Contato que "envia" (sem endpoint hoje; ver L7 do roadmap do web).

---

## 7. Status e decisões de produção

### Roadmaps
- **Ativos:** `roadmap-producao-vps.md` (Fase A concluída; **Fase B pendente, só no final**) e `roadmap-next-web-api.md` (Etapa 3, **Dia 0 amanhã**).
- **Pausados (retomar depois do go-live):** `roadmap-backend-pratico-revisao-modulos.md` (Bloco 3 em diante) e `roadmap-refacao-front-admin.md` (Fase 3 em diante). **Conferir** quais ainda valem.
- **Descontinuados e removidos do projeto:** consolidado-pos-modulos, admin-modulos, revisao-qualidade-e-paginas, upload-fotos, schedule-aninhado. Não citar.

### Etapas
1. PDF do Calendário — **concluída**.
2. Teste com 1 mês real pelas telas, 3 cargos — **conferir status**. A parte "R2 nas imagens" foi **adiada** (ver decisões).
3. next-web ligado ao backend — **em andamento (Dia 0)**.
4. Demonstração ao padre — pendente.
5. Fase B (VPS, domínio, HTTPS, deploy com rollback, backup offsite testado, monitor, go-live) — pendente.
6. Esqueci a senha, convite de coordenador (RN018), serviço de e-mail a escolher — pendente.
7. Fase 2 dos requisitos (doações) — pendente.

### Decisões travadas
- **VPS:** a Oracle Free **não está disponível para pessoa física no Brasil**; **provedor e tamanho em aberto** (opções pagas com prós/contras na Fase B, Bloco 4). VPS dedicada, Caddy no mesmo compose.
- **Domínio:** em aberto (ver com o padre).
- **Imagens:** **permanecem no Cloudinary por ora**; migrar para R2 só depois. `IMAGE_HOSTS` do web segue Cloudinary.
- **Backup offsite:** R2, bucket privado separado, token próprio, dump criptografado (continua valendo).
- **API só interna**; Postgres do projeto; imagens Docker no GHCR; alertas por e-mail; demonstração no notebook.
- **E-mail transacional:** serviço a escolher na etapa 6.
- **"Comunicados" → "Avisos" só no front.** Admin já renomeado; **falta o web**. Back, banco e endpoints seguem `Announcement`/`/announcements`.
- **Slug de Pastoral:** fixo (não muda ao renomear). Conferir no código se Eventos/Sacramentos regeneram no update e alinhar.

### Decisões do Dia 0 do web (L1-L6, travadas, sem código ainda)
- **L1** `slug` em Pastoral; migration gera slug das existentes a partir do nome.
- **L2** `GET /albums/slug/:slug` já com fotos; remover `description` de foto no web.
- **L3** `Event.coverUrl` com upload pelo `StorageService` (padrão de Avisos); fallback para capa do álbum; senão imagem padrão do web.
- **L4** itens `type: 'event'` do calendário ganham `slug`; só 2 cores (missa = liturgia, evento = eventos); "pastorais" depois.
- **L5** `Event.faq` (Json?), mesmo formato e validador do Sacramento (`[{question, answer}]`); sem FAQ, a seção não aparece no web.
- **L6** evento cancelado segue 404 no público.
- `GET /pastoral-groups` público: só `id, name, description, contact` + `slug`, sem coordenadores nem voluntários.

### Divisão de trabalho no roadmap do web
- **Henrique (depende do Dia 0):** Dia 0, header de pastorais (Dia 1), Dia 2 Pastorais, Dias 3, 4, 5, 6 e a limpeza do Dia 7.
- **Lucas (independente):** Dia 1 (base: `lib/api.ts`, `utils/date.ts`, mappers + Vitest, `error.tsx`/`not-found.tsx`, `NEST_API_URL`) exceto header; Dia 2 só Sacramentos; Dia 7 parte de Contato/Sobre Nós (sem apagar `src/data/**`).
- **Lucas não toca:** `schema.prisma`, migrations, `events/*`, `albums/*`, `pastoral-groups/*`, `calendar/*` no back.
- **Henrique não toca:** `lib/api.ts`, `utils/date.ts` e arquivos de Sacramentos no web até o PR do Lucas entrar na `dev`.

### Bloco/Dia em execução agora
**Etapa 3 — Dia 0 do `roadmap-next-web-api.md` (só back).** _(atualizar a cada sessão)_

---

## 8. Como manter este arquivo

- Ao travar decisão nova (RN, cargo, campo, infra), atualizar a seção correspondente aqui.
- Após o PR do Dia 0: atualizar a seção 2 (schema), a seção 4 (RN020 implementada) e a 7 (status).
- Formalizar RN018, RN019 e RN020 no documento de Requisitos e Regras de Negócio.
