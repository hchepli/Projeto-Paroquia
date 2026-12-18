"use client";

import Container from "@/components/layout/Container";

export default function ComunicadosError() {
  return (
    <Container className="w-full min-h-screen mt-20 pt-20">
      <p className="text-black/70">
        Não foi possível carregar os comunicados. Tente novamente mais tarde.
      </p>
    </Container>
  );
}
