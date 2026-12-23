import { NextRequest } from "next/server";
import { getCalendarEntries } from "@/services/calendarService";
import { isAllowedRange } from "@/utils/calendarRange";
import { getDayKey } from "@/utils/date";

export async function GET(request: NextRequest) {
  const start = request.nextUrl.searchParams.get("start") ?? "";
  const end = request.nextUrl.searchParams.get("end") ?? "";

  if (!isAllowedRange(start, end, getDayKey(new Date()))) {
    return Response.json({ message: "Período inválido." }, { status: 400 });
  }

  try {
    return Response.json(await getCalendarEntries(start, end));
  } catch (error) {
    console.error("Falha ao carregar o calendário:", error);
    return Response.json({ message: "Não foi possível carregar o calendário." }, { status: 502 });
  }
}