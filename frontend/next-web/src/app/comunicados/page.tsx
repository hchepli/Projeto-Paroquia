import { Suspense } from "react";
import { HatGlasses } from "lucide-react";
import Container from "@/components/layout/Container";
import ComunicadoHero from "@/components/ui/cards/ComunicadoHero";
import NewsSidebarCard from "@/components/ui/cards/NewsSidebarCard";
import AnnouncementCarousel from "@/components/ui/carousel/AnnouncementCarousel";
import { getAnnouncements } from "@/services/announcementService";

const FALLBACK_ANNOUNCEMENT_IMAGE = "/img/hero/eventos-img.png"; // usada quando o comunicado não tem imagem própria
const SIDEBAR_LIMIT = 2;

export default function Comunicados() {
    return (
        <Container className="w-full min-h-screen mt-20 pt-20">
            <Suspense fallback={<p className="text-black/60">Carregando comunicados...</p>}>
                <AnnouncementList />
            </Suspense>
        </Container>
    );
}

async function AnnouncementList() {
    // O mais recente vira o destaque, os dois seguintes vão para a lateral e o resto para o carrossel.
    const [featured, ...others] = await getAnnouncements();
    const sidebar = others.slice(0, SIDEBAR_LIMIT);
    const carousel = others.slice(SIDEBAR_LIMIT);

    if (!featured) {
        return <p className="text-black/60">Nenhum comunicado publicado ainda.</p>;
    }

    return (
        <>
            {/* HERO + SIDEBAR */}
            <section className="w-full grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-6 lg:gap-10 items-start">
                <ComunicadoHero
                    slug={featured.slug}
                    image={featured.image ?? FALLBACK_ANNOUNCEMENT_IMAGE}
                    imageAlt={featured.title}
                    badgeLabel={featured.category}
                    title={featured.title}
                />

                {/* Sidebar */}
                {sidebar.length > 0 && (
                    <div className="w-full min-w-0 flex flex-col gap-7 mt-2">
                        <div className="flex items-center gap-2 border-b-3 border-[#701513] pb-2 mb-2">
                            <HatGlasses size={32} className="text-black shrink-0" />
                            <h4 className="text-lg sm:text-xl font-semibold text-black">Fique por Dentro</h4>
                        </div>

                        {sidebar.map((announcement) => (
                            <NewsSidebarCard
                                key={announcement.id}
                                slug={announcement.slug}
                                image={announcement.image ?? FALLBACK_ANNOUNCEMENT_IMAGE}
                                imageAlt={announcement.title}
                                badgeLabel={announcement.category}
                                title={announcement.title}
                            />
                        ))}
                    </div>
                )}
            </section>

            {carousel.length > 0 && (
                <AnnouncementCarousel announcements={carousel} fallbackImage={FALLBACK_ANNOUNCEMENT_IMAGE} />
            )}
        </>
    );
}
