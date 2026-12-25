import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SwrProvider } from "@/components/swr-provider";

export const metadata: Metadata = {
  title: "Pemilu Raya OSIS | SMK Bogor",
  description:
    "Sistem E-Voting Resmi Pemilu Raya Ketua & Wakil Ketua OSIS SMK Bogor — aman, transparan, terhubung Google Spreadsheet.",
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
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
