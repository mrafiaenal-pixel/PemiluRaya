"use client";

import { SWRConfig } from "swr";
import { SWR_CONFIG, clientFetch } from "@/lib/api";

/** Satu konfigurasi SWR untuk seluruh app: retry 3x jeda 2 detik, cache 5 menit. */
export function SwrProvider({ children }: { children: React.ReactNode }) {
  return (
    <SWRConfig value={{ ...SWR_CONFIG, fetcher: (url: string) => clientFetch(url) }}>
      {children}
    </SWRConfig>
  );
}
