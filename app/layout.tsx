import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VM-tipping 2026",
  description: "Lukket tippekonkurranse for Fotball-VM 2026"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="no">
      <body>{children}</body>
    </html>
  );
}
