"use client";

import { useEffect, useState } from "react";
import type { OverviewSectionKey } from "@/lib/types/auth";
import type { SuratArsipItem } from "@/lib/types/persuratan";
import type { ApresiasiSubmisiItem } from "@/lib/types/apresiasi";
import type { AgendaKalender } from "@/lib/types/kalender";
import type { ContentPlanItem } from "@/lib/types/content-planner";
import { getDaftarSurat } from "@/lib/supabase/persuratan";
import { getAllApresiasiSubmisi } from "@/lib/supabase/apresiasi";
import { getAgendaKalender } from "@/lib/supabase/kalender";
import { getContentPlans } from "@/lib/supabase/content-planner";

interface OverviewData {
  suratList: SuratArsipItem[];
  submisiList: ApresiasiSubmisiItem[];
  agendaList: AgendaKalender[];
  contentPlans: ContentPlanItem[];
  loading: boolean;
}

const KOSONG: OverviewData = { suratList: [], submisiList: [], agendaList: [], contentPlans: [], loading: true };

// Memuat daftar yang belum dimuat page, hanya untuk section yang dimiliki role
export function useOverviewData(sections: OverviewSectionKey[], kabinetId: string | null): OverviewData {
  const [data, setData] = useState<OverviewData>(KOSONG);
  const kunci = sections.join(",");

  useEffect(() => {
    let batal = false;
    const punya = (s: OverviewSectionKey) => kunci.split(",").includes(s);
    const kosong = <T,>(): Promise<T[]> => Promise.resolve([]);

    Promise.allSettled([
      punya("surat_tanda_tangan") && kabinetId ? getDaftarSurat(kabinetId) : kosong<SuratArsipItem>(),
      punya("apresiasi_baru") ? getAllApresiasiSubmisi().then((r) => r.data) : kosong<ApresiasiSubmisiItem>(),
      punya("agenda_kalender") ? getAgendaKalender() : kosong<AgendaKalender>(),
      punya("konten_saya") || punya("konten_minggu_ini") ? getContentPlans() : kosong<ContentPlanItem>(),
    ]).then(([surat, submisi, agenda, konten]) => {
      if (batal) return;
      const ambil = <T,>(r: PromiseSettledResult<T[]>): T[] => (r.status === "fulfilled" ? r.value : []);
      setData({
        suratList: ambil(surat),
        submisiList: ambil(submisi),
        agendaList: ambil(agenda),
        contentPlans: ambil(konten),
        loading: false,
      });
    });

    return () => {
      batal = true;
    };
  }, [kunci, kabinetId]);

  return data;
}
