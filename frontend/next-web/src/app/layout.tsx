import type { Metadata } from "next";
import { connection } from "next/server";
import { Geist, Geist_Mono } from "next/font/google";
import "../styles/globals.css";
import HeaderComponent from "../components/layout/HeaderComponent";
import FooterCompoqnent from "../components/layout/FooterComponent";
import { getAllPastorals } from "../services/pastoralService";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Paróquia Divino Espírito Santo - Joinville",
  description: "Site oficial da Paróquia Divino Espírito Santo - venha nos visitar",
};

// O menu não pode derrubar o site: se a API falhar, ele sai sem as pastorais.
async function getMenuPastorals() {
  // Fora do try, para o catch não engolir o aviso do Next durante o build.
  await connection();

  try {
    return await getAllPastorals();
  } catch (error) {
    console.error("Falha ao carregar as pastorais do menu:", error);
    return [];
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pastorals = await getMenuPastorals();

  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <HeaderComponent pastorals={pastorals} />
        <main className="min-h-full flex flex-col">
        {children}
        </main>
        <FooterCompoqnent />
        </body>
    </html>
  );
}