import { redirect } from "next/navigation";
import { VoteGrid } from "@/components/vote-grid";
import { callAppsScript, getCalonCached } from "@/lib/api";
import { currentVoter } from "@/lib/server-auth";
import type { Calon } from "@/types";

export const dynamic = "force-dynamic";

export default async function VotePage() {
  const voter = await currentVoter();
  if (!voter) redirect("/?alasan=sesi");

  let calonAwal: Calon[] = [];
  try {
    // Validasi token langsung ke Apps Script + ambil calon dari cache (paralel).
    const [, daftar] = await Promise.all([
      callAppsScript("cekSesi", { nis: voter.nis, token: voter.token }, { retries: 1 }),
      getCalonCached(),
    ]);
    calonAwal = daftar;
  } catch {
    redirect("/?alasan=sesi");
  }

  return <VoteGrid nama={voter.nama} peran={voter.peran || "siswa"} calonAwal={calonAwal} />;
}
