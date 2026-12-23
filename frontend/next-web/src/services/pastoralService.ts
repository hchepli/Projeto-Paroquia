import { apiGet, apiGetOrNull } from "@/lib/api";
import { Pastoral } from "@/types/institutional/pastoral";

// A API já devolve só os campos públicos, no mesmo formato de Pastoral.
export async function getAllPastorals(): Promise<Pastoral[]> {
  return apiGet<Pastoral[]>("/pastoral-groups");
}

export async function getPastoralDetail(slug: string): Promise<Pastoral | null> {
  return apiGetOrNull<Pastoral>(`/pastoral-groups/slug/${encodeURIComponent(slug)}`);
}