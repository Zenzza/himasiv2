"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { keluarOprec } from "@/lib/supabase/oprec";

export default function TombolKeluar({ className }: { className: string }) {
  const router = useRouter();
  const [galat, setGalat] = useState("");
  return (
    <>
      <button
        type="button"
        className={className}
        onClick={async () => {
          setGalat("");
          try {
            await keluarOprec();
            router.replace("/oprec");
          } catch (err) {
            setGalat((err as Error).message);
          }
        }}
      >
        Keluar
      </button>
      {galat && <span role="alert"> {galat}</span>}
    </>
  );
}
