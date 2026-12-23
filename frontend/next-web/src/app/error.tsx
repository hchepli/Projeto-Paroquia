"use client";

import { useEffect } from "react";
import Container from "@/components/layout/Container";

export default function GlobalError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Container className="w-full min-h-screen mt-20 pt-20">
      <div className="flex flex-col gap-4 items-start">
        <p className="text-black/70">
          Não foi possível carregar esta página. Tente novamente mais tarde.
        </p>
        <button
          type="button"
          onClick={() => unstable_retry()}
          className="rounded-full border border-[#701513] px-6 py-2 text-[#701513] hover:bg-[#701513]/5 transition-colors"
        >
          Tentar de novo
        </button>
      </div>
    </Container>
  );
}