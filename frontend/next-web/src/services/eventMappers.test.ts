import { describe, expect, it } from "vitest";
import {
  ApiEvent,
  ApiEventDetail,
  FALLBACK_EVENT_IMAGE,
  getEventStatus,
  parseFaq,
  toEventDetail,
  toEventListItem,
  toEventSlide,
} from "@/services/eventMappers";

const NOW = new Date("2026-07-22T15:00:00.000Z"); // quarta, 12h em SP

const base: ApiEvent = {
  id: 7,
  slug: "festa-junina",
  name: "Festa Junina",
  description: null,
  startDate: "2026-07-25T21:00:00.000Z",
  endDate: null,
  location: "Salão paroquial",
  coverUrl: null,
  category: null,
};

describe("getEventStatus", () => {
  it("evento de hoje à noite (23h UTC) é 'today'", () => {
    expect(getEventStatus("2026-07-22T23:00:00.000Z", null, NOW)).toBe("today");
  });

  it("evento de vários dias é 'today' no meio do período", () => {
    expect(getEventStatus("2026-07-21T12:00:00.000Z", "2026-07-23T12:00:00.000Z", NOW)).toBe("today");
  });

  it("21h30 de ontem em SP (00h30 UTC de hoje) é 'past'", () => {
    expect(getEventStatus("2026-07-22T00:30:00.000Z", null, NOW)).toBe("past");
  });

  it("evento futuro é 'future'", () => {
    expect(getEventStatus(base.startDate, null, NOW)).toBe("future");
  });
});

describe("toEventListItem", () => {
  it("usa a imagem padrão, descrição vazia e categoria nula quando faltam", () => {
    const item = toEventListItem(base, NOW);
    expect(item.image).toBe(FALLBACK_EVENT_IMAGE);
    expect(item.description).toBe("");
    expect(item.category).toBeNull();
    expect(item.id).toBe(7);
    expect(item.status).toBe("future");
  });

  it("usa a capa e o nome da categoria vindos da API", () => {
    const item = toEventListItem(
      { ...base, coverUrl: "https://res.cloudinary.com/x/capa.jpg", category: { id: 1, name: "Festa" } },
      NOW,
    );
    expect(item.image).toBe("https://res.cloudinary.com/x/capa.jpg");
    expect(item.category).toBe("Festa");
  });
});

describe("toEventSlide", () => {
  it("monta o slide com título em maiúsculas e imagem padrão", () => {
    const slide = toEventSlide(base);
    expect(slide.titleLines).toEqual(["FESTA JUNINA"]);
    expect(slide.image).toBe(FALLBACK_EVENT_IMAGE);
    expect(slide.cardTitle).toBe("Festa Junina");
  });
});

describe("parseFaq", () => {
  it("aceita só itens com pergunta e resposta em texto", () => {
    expect(
      parseFaq([
        { question: "Tem estacionamento?", answer: "Sim." },
        { question: "Sem resposta" },
        null,
        "texto solto",
        { question: "", answer: "vazia" },
      ]),
    ).toEqual([{ question: "Tem estacionamento?", answer: "Sim." }]);
  });

  it("devolve lista vazia para null ou formato inesperado", () => {
    expect(parseFaq(null)).toEqual([]);
    expect(parseFaq({ question: "a", answer: "b" })).toEqual([]);
  });
});

describe("toEventDetail", () => {
  const detail: ApiEventDetail = {
    ...base,
    faq: null,
    albums: [{ id: 3, title: "Festa 2025", slug: "festa-2025" }],
  };

  it("monta álbuns, FAQ vazio e o link de WhatsApp com o texto codificado", () => {
    const result = toEventDetail(detail, "https://wa.me/5547999999999?text=antigo", NOW);
    expect(result.albums).toEqual([{ id: 3, title: "Festa 2025", slug: "festa-2025" }]);
    expect(result.faq).toEqual([]);
    expect(result.hasOwnImage).toBe(false);
    expect(result.whatsappHref.startsWith("https://wa.me/5547999999999?text=")).toBe(true);
    expect(result.whatsappHref).toContain(encodeURIComponent("Festa Junina"));
  });
});