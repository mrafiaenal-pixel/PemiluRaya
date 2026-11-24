import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SwrProvider } from "@/components/swr-provider";

export const metadata: Metadata = {
  title: "Pemilu Raya OSIS | SMK Bogor",
  description: "E-Voting Pemilu Raya OSIS SMK Bogor — aman, cepat, satu NIS satu suara.",
};

export const viewport: Viewport = {
  themeColor: "#0b0f19",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <SwrProvider>{children}</SwrProvider>
      </body>
    </html>
  );
}
