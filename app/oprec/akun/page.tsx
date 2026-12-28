import { Suspense } from "react";
import type { Metadata } from "next";
import GerbangAkun from "@/components/oprec/gerbang-akun";

export const metadata: Metadata = { title: "Buat Akun Open Recruitment", robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <GerbangAkun layar="akun" />
    </Suspense>
  );
}
