import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Ami Invisible – Tirage au sort de cadeaux",
  description:
    "Organise ton échange de cadeaux en famille ou en association : tirage au sort secret, exclusions, budget et listes d'envies.",
};

export const viewport: Viewport = { themeColor: "#1f5e4b" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${nunito.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
