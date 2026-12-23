import Link from "next/link";
import Container from "@/components/layout/Container";

export default function MassNotFound() {
  return (
    <Container className="w-full min-h-screen mt-20 pt-20 pb-20">
      <div className="flex flex-col gap-3 py-20 text-center">
        <p className="text-black/70 text-lg font-medium">Missa não encontrada.</p>
        <Link href="/calendario" className="text-[#701513] underline w-fit mx-auto">
          Voltar para o calendário
        </Link>
      </div>
    </Container>
  );
}