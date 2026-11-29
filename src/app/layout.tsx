import type { Metadata } from "next";
import { Geist, Geist_Mono, Tektur } from "next/font/google";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import ScorrimentoMorbido from "@/components/scorrimento/ScorrimentoMorbido";
import SfondoNotte from "@/components/sfondo/SfondoNotte";
import { sito } from "@/content/sito";
import "lenis/dist/lenis.css";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Font dei titoli, del nome e delle scritte cifrate
const tektur = Tektur({
  variable: "--font-tektur",
  subsets: ["latin"],
  // Asse della larghezza per le lettere elastiche
  axes: ["wdth"],
});

export const metadata: Metadata = {
  title: sito.meta.title,
  description: sito.meta.description,
};

const links = [
  { href: "/#competenze", label: sito.sezioni.competenze.menu },
  { href: "/#progetti", label: sito.sezioni.progetti.titolo },
  { href: "/#contatti", label: sito.sezioni.contatti.titolo },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="it"
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} ${tektur.variable} h-full antialiased`}
    >
      <body data-tone="dark" className="min-h-full bg-surface text-fg">
        <ScorrimentoMorbido />
        <SfondoNotte />
        <Navbar nome={sito.hero.nome} logo={sito.hero.logo} links={links} />
        {children}
        <Footer />
      </body>
    </html>
  );
}
