import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CalendarDays, ChevronLeft, Church, Clock, MapPin } from "lucide-react";
import Container from "@/components/layout/Container";
import { getMassDetail } from "@/services/massService";

interface MassDetailPageProps {
  params: Promise<{ id: string }>;
}

const SITE_NAME = "Paróquia Divino Espírito Santo";

export async function generateMetadata({ params }: MassDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  // Fora do try, para o catch não engolir o aviso do Next durante o build.
  await connection();

  try {
    const mass = await getMassDetail(id);
    if (!mass) return { title: `Missa não encontrada | ${SITE_NAME}` };

    const title = `${mass.title} | ${SITE_NAME}`;
    const description = `${mass.weekday}, ${mass.date}, às ${mass.time}. ${mass.location}.`;
    return { title, description, openGraph: { title, description, type: "website" } };
  } catch (error) {
    console.error("Falha ao montar os metadados da missa:", error);
    return { title: `Missa | ${SITE_NAME}` };
  }
}

export default async function MassDetailPage({ params }: MassDetailPageProps) {
  const { id } = await params;
  const mass = await getMassDetail(id);
  if (!mass) notFound();

  return (
    <Container className="w-full min-h-screen mt-20 pt-20 pb-20">
      <Link
        href="/calendario"
        className="inline-flex items-center gap-1 text-sm text-black/60 hover:text-black transition-colors mb-6"
      >
        <ChevronLeft size={16} />
        Voltar para o Calendário
      </Link>

      <div className="flex flex-col lg:flex-row gap-8 lg:gap-10">
        <div className="flex-1 min-w-0 flex flex-col gap-4">
          <div className="flex items-center gap-2 text-[#701513]">
            <Church size={22} />
            <span className="text-sm font-medium">{mass.isSpecial ? "Missa especial" : "Santa Missa"}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-black break-words">
            {mass.title}
          </h1>

          {mass.notes && (
            <p className="text-black/70 text-base lg:text-lg leading-relaxed whitespace-pre-line break-words">
              {mass.notes}
            </p>
          )}

          {mass.pastoralNames.length > 0 && (
            <section className="flex flex-col gap-3 mt-4">
              <h2 className="text-lg font-semibold text-black border-b-2 border-[#701513] pb-1">
                Pastorais participantes
              </h2>
              <ul className="flex flex-wrap gap-2">
                {mass.pastoralNames.map((name) => (
                  <li key={name} className="text-sm font-medium rounded-full px-3 py-1 bg-[#701513]/10 text-[#701513]">
                    {name}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="w-full lg:w-[320px] shrink-0">
          <div className="lg:sticky lg:top-28 flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-6 text-black/70 text-sm lg:text-base">
            <span className="flex items-start gap-2">
              <CalendarDays size={18} className="shrink-0 mt-0.5" />
              {mass.weekday}, {mass.date}
            </span>
            <span className="flex items-start gap-2">
              <Clock size={18} className="shrink-0 mt-0.5" />
              {mass.time}
            </span>
            <span className="flex items-start gap-2">
              <MapPin size={18} className="shrink-0 mt-0.5" />
              {mass.location}
            </span>
          </div>
        </aside>
      </div>
    </Container>
  );
}