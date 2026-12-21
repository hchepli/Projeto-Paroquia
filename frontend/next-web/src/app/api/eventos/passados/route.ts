import { NextRequest } from "next/server";
import { getPastEvents } from "@/services/eventService";

const MAX_PAGE = 200;

// "Ver mais" do histórico de eventos. O navegador fala só com o site; a API continua interna.
export async function GET(request: NextRequest) {
  const page = Number(request.nextUrl.searchParams.get("page"));
  if (!Number.isInteger(page) || page < 1 || page > MAX_PAGE) {
    return Response.json({ message: "Página inválida." }, { status: 400 });
  }

  try {
    return Response.json(await getPastEvents(page));
  } catch (error) {
    console.error("Falha ao carregar eventos passados:", error);
    return Response.json({ message: "Não foi possível carregar os eventos." }, { status: 502 });
  }
}