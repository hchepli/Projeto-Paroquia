# Roadmap — next-web ligado à API (Etapa 3)

Repositório: `hchepli/Projeto-Paroquia` (`frontend/next-web`, `frontend/next-admin`, `backend/nest-api`)
Base da análise: `main` no commit `1102aec` (PR #12, comunicados já ligados à API).
Regras do projeto mantidas: relatório antes de alterar, uma etapa por vez, decisões em aberto com prós/contras e **AGUARDAR**, um PR por Dia com CI verde.

---

## 1. Como o admin conversa com a API (e o que o web deve copiar ou não)

**Admin:** navegador → Route Handler (`src/app/api/*`) → `apiFetch` → Nest (`http://api:3000`). Existe porque o admin tem sessão (cookie `access_token`), escreve dados, precisa de CSRF/Origin, teto de tamanho e tratamento de 401. A API nunca é vista pelo navegador.

**Web (hoje):** o PR #12 já criou o padrão certo para leitura pública, em `src/lib/api.ts`:
- só roda no servidor (`NEST_API_URL`, sem `NEXT_PUBLIC_`);
- timeout de 10 s, `connection()` para o build não chamar a API;
- `apiGet` (erro em qualquer não-2xx) e `apiGetOrNull` (404 vira `null`);
- página é Server Component com `Suspense`, e `error.tsx` mostra a mensagem de falha (ver `/comunicados`).

**Conclusão:** o web **não precisa** de Route Handlers para ler. Server Components chamam a API direto, como em Comunicados. O navegador só precisa de Route Handler em **dois** casos:
1. **Calendário** (cliente), que busca outro mês ao navegar → `GET /api/calendar` (leitura).
2. **Garantir Presença** (escrita sem login) → `POST /api/presenca`.

Todo o resto é Server Component. Isso também resolve SEO/Open Graph (RNF014), que as páginas `"use client"` atuais não atendem.

---

## 2. Estado atual do web

| Área | Hoje | Origem dos dados |
|---|---|---|
| Comunicados (lista e detalhe) | ✅ ligado à API | `announcementService` → `/announcements` |
| Home (slides de eventos, programação da semana) | página inteira `"use client"` | mock + `setTimeout(300)` |
| Eventos (lista e detalhe) | client + hooks | `eventMock`, `photoMock`, `albumMock`, FAQ fixo |
| Calendário | client | `calendarEntryMock` |
| Missa `/missas/[id]` | placeholder ("em breve") | — |
| Sacramentos (lista e detalhe) | client + hooks | `sacramentMock` + FAQ mock |
| Pastorais (lista, detalhe, dropdown do header) | client + hooks; o **header** importa `pastoralMock` direto | `pastoralMock` |
| Galeria (lista e detalhe) | client + hooks | `albumMock` + `photoMock` |
| Contato | client + hooks | `contactInfo/Highlight/Action` mocks |
| Sobre Nós | página estática | — |

Todos os services mockados terminam com um `TODO: quando o backend existir…`; o padrão de troca já está desenhado.

---

## 3. Mapa mock → endpoint público

| Tela | Endpoint (já público no Nest) | Observação |
|---|---|---|
| Sacramentos | `GET /sacraments`, `GET /sacraments/slug/:slug` | já ordenado por `displayOrder`; `faq` vem como JSON; `requiredDocuments` é texto |
| Pastorais | `GET /pastoral-groups`, `GET /pastoral-groups/:id` | só `id, name, description, contact`; **sem slug** (ver L1) |
| Eventos lista | `GET /events?period=upcoming\|past&limit&page` | só `ACTIVE`; teto `limit=100` |
| Evento detalhe | `GET /events/slug/:slug` | traz categoria, pastorais, missa, `albums[{id,title,slug}]` |
| Garantir Presença | `POST /attendance-confirmations` | 5 req/min por IP; body `{name, contact, eventId}` |
| Calendário | `GET /calendar?start&end` (ISO, máx. 366 dias) | itens `{id,title,date,type}` |
| Programação da semana (Home) | `GET /masses?startDate&endDate&limit=100&order=asc` | só campos públicos |
| Detalhe de missa | `GET /masses/:id` | traz nomes das pastorais |
| Galeria lista | `GET /albums` | já com `photoCount`, `coverUrl`, `eventName`; sem paginação |
| Galeria detalhe | `GET /photos?albumId=` (+ álbum) | ver L2 |
| Comunicados | `GET /announcements` | ✅ feito |
| Contato / Sobre Nós | — | hardcoded (RN011) |

---

## 4. Lacunas entre o que o site mostra e o que a API entrega

Cada uma precisa de decisão antes de codar.

**L1. Pastoral não tem `slug`.** As rotas do site são `/pastorais/[slug]` e a API só busca por `id`.
- (a) Criar `slug` no back (migration + geração automática, igual a eventos/álbuns/sacramentos). + URL estável e padrão único. − mexe em schema, DTO e admin.
- (b) Rota `/pastorais/[id]` sem slug. + zero mudança no back. − URL feia, foge do padrão do site.
- (c) Derivar o slug do nome no front e achar na lista. + sem back. − quebra se renomearem a pastoral; duplica a regra de slug.
- **Sugestão: (a)**, por consistência.

**L2. Álbum não tem busca por slug e `GET /albums/:id` não devolve fotos.**
- (a) Novo `GET /albums/slug/:slug` já com fotos. + 1 chamada, padrão dos outros módulos. − pequena mudança no back.
- (b) Listar álbuns, achar o slug no front e chamar `/photos?albumId=`. + sem back. − 2 chamadas e lista inteira só para achar um.
- **Sugestão: (a).** O campo `description` da foto no front não existe no banco: remover.

**L3. Evento não tem imagem.** O mock pega a capa do álbum vinculado. A lista pública não traz álbum; o detalhe traz `albums` sem fotos.
- (a) Back devolver `coverUrl` (capa do primeiro álbum vinculado) na lista e no detalhe. + simples para o front. − pequena mudança no back.
- (b) Só imagem padrão nos eventos. + nada a fazer. − Home perde o apelo visual (slides usam a imagem).
- Galeria do evento (fotos): depende de L2.

**L4. Itens do calendário não trazem `slug` do evento, nem fim, nem categoria.** Clicar num evento vai para `/eventos/[slug]`.
- Mínimo: acrescentar `slug` aos itens `type: 'event'`. Categoria: missa → "liturgia", evento → "eventos"; a cor "pastorais" só se decidirmos usar a categoria do evento ou suas pastorais.

**L5. FAQ de evento não existe no back** (só no mock). Sacramento tem `faq` real.
- Manter um bloco fixo de perguntas no front (hardcoded) ou remover. Não vale criar campo no back agora.

**L6. Evento cancelado devolve 404 no público.** O aviso "evento cancelado" do detalhe deixa de existir. Aceitar (mais simples) ou criar rota que devolva cancelados.

**L7. Itens sem endpoint e fora do MVP:** newsletter (Home), formulário de Contato (campos sem estado, nada é enviado hoje), "Faça sua doação" / "Contribuir" (Fase 2, RN013), "Faça seu testemunho". Decidir: esconder, ou deixar com texto claro de "em breve". **Não deixar formulário que parece enviar e não envia.**

**L8. Tipos:** ids no front são `string`, na API são `number`; `Pastoral`, `Album`, `Sacrament` etc. precisam alinhar com o JSON real.

**L9. Fuso horário.** A API devolve ISO em UTC. O mock agrupa dias com `toISOString().slice(0,10)`, o que joga uma missa das 20h de Joinville para o dia seguinte. Toda decisão de "hoje / amanhã / dia da semana / mês" no front precisa usar `America/Sao_Paulo`.

**L10. IP real no Garantir Presença.** Cadeia: navegador → Caddy → **web (Next)** → api. A API vê o IP do container do web; sem tratamento, **todos os visitantes dividem o mesmo limite de 5/min**. O Route Handler do web precisa repassar o IP real (do header que o Caddy define) em `X-Forwarded-For`, e `TRUST_PROXY_HOPS` (hoje `1` no `.env.prod.example`) precisa bater com essa topologia. Provar com script, como já previsto no Bloco 5 da Fase B.

**L11. Cache.** `connection()` deixa tudo dinâmico (cada visita chama a API). Para esta etapa é aceitável; ISR para Sacramentos/Pastorais/Sobre Nós (RNF016) fica como decisão separada (seção 7).

**L12. Imagens.** Várias telas usam `<img>` e `IMAGE_HOSTS` vem com Cloudinary. Quando o R2 for o storage (decisão já tomada), `IMAGE_HOSTS` precisa apontar para o host público do R2 (valor lido **no build**).

---

## 5. Decisões em aberto (a IA apresenta e AGUARDA)

1. L1 — slug de Pastoral (a, b ou c).
2. L2 — álbum por slug (a ou b).
3. L3 — imagem de evento (a ou b).
4. L4 — categorias do calendário.
5. L5 e L6 — FAQ de evento e evento cancelado.
6. L7 — o que fazer com newsletter, contato, doação e testemunho.
7. Cache/ISR para páginas pouco variáveis (agora ou depois do demo ao padre).
8. Detalhe de missa: implementar (já há endpoint) ou manter o placeholder.

---

## 6. Plano de execução (um PR por Dia)

### Dia 0 — Decisões e mini-PR no back
- Fechar as decisões 1 a 5 acima.
- Back (só o que for aprovado): `slug` em Pastoral, `GET /albums/slug/:slug` com fotos, `coverUrl` em evento, `slug` nos itens do calendário. Com testes de service e migration, sem mexer em rota que o admin usa.
- Conferir quais rotas públicas já têm limite de taxa (Throttler global suave do Bloco 1/Dia 2 da Fase A).

**Teste:** `npm test` do back verde; `curl.exe` nos endpoints novos sem token.
**Checklist:** ☐ decisões registradas ☐ back publicado e testado ☐ nenhuma rota do admin mudou de contrato

### Dia 1 — Base do web
- `lib/api.ts`: aceitar query string tipada, helper para paginação (`fetchAllPages` respeitando `limit ≤ 100`), erro padronizado e log técnico no servidor (sem repassar texto interno ao visitante).
- Alinhar `types/*` com o JSON real (ids numéricos, sem campos inventados).
- `utils/date.ts`: funções em `America/Sao_Paulo` (dia, hora, mês, "hoje/amanhã").
- Padrão de mapper (`toX(apiX)`), como em `announcementService`, com **testes unitários** (Vitest) só dos mappers e das datas.
- `layout.tsx` (servidor) busca as pastorais e entrega ao `HeaderComponent` por props; se a API falhar, dropdown vazio e o site continua.
- `error.tsx` e `not-found.tsx` genéricos; `NEST_API_URL` no `.env.example` e no compose.

**Teste:** `npm run lint && npm test && npm run build` sem API no ar; com API parada, o header ainda renderiza.
**Checklist:** ☐ nenhum `NEXT_PUBLIC_` novo ☐ datas testadas com missa às 20h ☐ build passa sem rede

### Dia 2 — Sacramentos e Pastorais
- Páginas viram Server Components; remover hooks `useSacrament(s)`, `usePastoral(s)`.
- Sacramento: `faq` vem da API; `requiredDocuments` quebrado em lista no mapper; link de WhatsApp montado com o número do Contato (continua hardcoded, RN011).
- Pastoral: rota conforme L1.
- `generateMetadata` (título, descrição, Open Graph) nas páginas de detalhe.
- 404 real (`notFound()`) quando a API devolver 404.

**Teste:** criar/editar/reordenar sacramento e pastoral no admin → refletir no site; slug inexistente → 404.
**Checklist:** ☐ sem `data/institutional/{sacrament,pastoral}.ts` ☐ ordem do admin respeitada

### Dia 3 — Eventos e Home
- `/eventos`: `period=upcoming` e `period=past`, agrupando por mês em fuso SP; paginação ou "ver mais" para o histórico.
- `/eventos/[slug]`: dados reais, galeria conforme L3/L2, FAQ conforme L5, banner de cancelado conforme L6.
- Home: dividir em **Server Component** (busca dados) + **ilhas client** só do que é interativo (carrossel de eventos e carrossel da semana). Slides: próximos eventos; programação: 7 dias de `GET /masses`.
- A âncora `#garantir-presenca` já existe; o formulário vem no Dia 6.

**Teste:** evento passado, de hoje e futuro; evento cancelado no admin some da lista; missa das 20h aparece no dia certo.
**Checklist:** ☐ Home sem `"use client"` na página ☐ sem `useUpcomingEventSlides`/`useWeeklyMassSchedule` ☐ evento sem imagem usa a padrão

### Dia 4 — Calendário e detalhe de missa
- Route Handler `GET /api/calendar?start&end`: valida as duas datas, limita o intervalo, chama a API e devolve só o necessário. Mensagem simples em caso de falha.
- `EventCalendar` busca o intervalo visível ao navegar mês/semana/dia (e pré-carrega o mês atual no servidor).
- Categoria da cor conforme L4. Clique: evento → `/eventos/[slug]`; missa → `/missas/[id]` (implementar com `GET /masses/:id` ou manter o placeholder, decisão 8).
- Observação: `GET /calendar` gera missas recorrentes como efeito colateral (`ensureGenerated`). Se muita gente navegar meses futuros, isso escreve no banco; limitar a navegação no front (ex.: até 12 meses à frente).

**Teste:** navegar 3 meses, voltar, trocar visões; API parada → aviso simples, sem tela branca.
**Checklist:** ☐ navegador nunca chama a API direto ☐ intervalo limitado ☐ sem `calendarEntryMock`

### Dia 5 — Galeria
- Lista com `GET /albums` (filtrar `photoCount > 0`, capa com fallback); detalhe conforme L2 com fotos reais.
- `PhotoLightbox` e grids continuam client; dados vêm por props.
- Álbum vinculado a evento: link para o evento quando existir.

**Teste:** álbum com várias fotos, sem capa marcada, sem fotos, avulso e vinculado a evento.
**Checklist:** ☐ sem `albumMock`/`photoMock` ☐ imagens carregam com o host do R2 em `IMAGE_HOSTS`

### Dia 6 — Garantir Presença (única escrita pública)
- Formulário no detalhe do evento (nome + contato), com **aviso de privacidade** (LGPD, RNF007): finalidade, dado mínimo, como pedir exclusão, e a frase da RN012 (não reserva lugar).
- `POST /api/presenca` no web: confere `Origin`, teto de tamanho do corpo, valida campos, **repassa o IP real** em `X-Forwarded-For` (L10), aplica um limite próprio por IP além do da API, nunca devolve texto interno do back; usa a resposta neutra que a API já devolve (não revela quem já confirmou).
- Botão "Garantir Vaga" deixa de ser só link de WhatsApp; WhatsApp pode ficar como alternativa.
- Evento encerrado/cancelado: formulário some ou mostra mensagem simples.

**Teste:** envio válido; repetido (mesma resposta); contato inválido; 6 envios em 1 min do mesmo IP (6º recusado) **e** envio de outro IP logo depois (aceito) — esse último prova que o limite não é global.
**Checklist:** ☐ limite por IP provado com script ☐ `TRUST_PROXY_HOPS` documentado para a topologia ☐ nenhum dado pessoal em log do web

### Dia 7 — Contato, Sobre Nós, limpeza e fechamento
- Contato e Sobre Nós: dados passam a ser constantes no código (sem service/hook/delay falso). Formulário e newsletter conforme L7.
- Apagar `src/data/**` (mocks), services e hooks sem uso, `useAsyncData` se sobrar sem consumidor, `DELAY_MS`.
- Revisão de segurança do web: nenhuma URL do back no bundle, headers (X-Frame-Options, nosniff, Referrer-Policy; CSP em report-only), `robots`/`sitemap` básicos (RNF014).
- Prod: ativar o serviço `web` no compose (hoje comentado) e o bloco no `Caddyfile`; `IMAGE_HOSTS` do R2; `NEST_API_URL=http://api:3000`.
- Roteiro de teste final (visitante, celular e tablet) e atualização do `maestro-contexto-paroquia.md` (seção 7).

**Teste:** `grep -rn "Mock\|setTimeout" src` sem resultado; build e `docker compose up` locais; navegação completa com a API fora do ar (cada página mostra aviso simples).
**Checklist:** ☐ zero mock ☐ CI verde ☐ demo no notebook rodando contra API real ☐ maestro atualizado

---

## 7. Cache e ISR (decisão separada, depois do Dia 7)

Hoje cada visita chama a API. Para uma paróquia isso é aceitável. Se quiser aplicar RNF016, o caminho é `revalidate` por página em Sacramentos, Pastorais e (futuramente) Sobre Nós, com a ressalva de que o build não tem API: seria preciso gerar sob demanda em vez de no build. Medir antes, como nos outros roadmaps.

## 8. Ordem e dependências

```
Dia 0 (back) ─> Dia 1 (base) ─┬─> Dia 2 (Sacramentos/Pastorais)
                              ├─> Dia 3 (Eventos/Home) ─> Dia 6 (Garantir Presença)
                              ├─> Dia 4 (Calendário)
                              └─> Dia 5 (Galeria)  [depende de L2/L3 do Dia 0]
Dia 7 fecha tudo.
```

Dias 2, 4 e 5 são independentes entre si depois do Dia 1.

## 9. Fora desta etapa

Doações e Campanhas (Fase 2), área do paroquiano (Fase 4), envio real do formulário de Contato e newsletter (só se decidirmos criar endpoint e e-mail na Etapa 6), PDF do Calendário (admin, Etapa 1).

## 10. Quadro de acompanhamento

| Dia | O que mudei | Decisão (e por quê) | Risco aberto | PR |
|---|---|---|---|---|
| | | | | |
