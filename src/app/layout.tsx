import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Projekt-Titel",
  description: "Projekt-Beschreibung",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body>{children}</body>
    </html>
  );
}
