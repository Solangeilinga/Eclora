import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Éclora — Grandir en confiance",
  description:
    "Un espace pour apprendre à se connaître, prendre confiance et grandir à son rythme.",
  icons: { icon: "/eclora-symbol.svg", shortcut: "/eclora-symbol.svg" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
