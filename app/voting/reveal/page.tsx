import type { Metadata } from "next";
import { Suspense } from "react";
import RevealScreen from "@/components/voting/reveal/reveal-screen";
import s from "@/components/voting/reveal/reveal.module.css";

export const metadata: Metadata = {
  title: "Layar Pengumuman E-Voting",
  robots: { index: false, follow: false },
};

export default function RevealPage() {
  return (
    <Suspense fallback={<div className={s.layar} />}>
      <RevealScreen />
    </Suspense>
  );
}
