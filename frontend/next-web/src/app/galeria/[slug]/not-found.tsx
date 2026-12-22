import Link from "next/link";
import Container from "@/components/layout/Container";

export default function AlbumNotFound() {
  return (
    <Container className="w-full min-h-screen mt-20 pt-20 pb-20">
      <div className="flex flex-col gap-3 py-20 text-center">
        <p className="text-black/70 text-lg font-medium">Álbum não encontrado.</p>
        <Link href="/galeria" className="text-[#701513] underline w-fit mx-auto">
          Voltar para a galeria
        </Link>
      </div>
    </Container>
  );
}
