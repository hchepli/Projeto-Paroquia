import Link from "next/link";
import Container from "@/components/layout/Container";

export default function EventNotFound() {
  return (
    <Container className="w-full min-h-screen mt-20 pt-20 pb-20">
      <div className="flex flex-col gap-3 py-20 text-center">
        <p className="text-black/70 text-lg font-medium">Evento não encontrado.</p>
        <Link href="/eventos" className="text-[#701513] underline w-fit mx-auto">
          Voltar para a lista de eventos
        </Link>
      </div>
    </Container>
  );
}