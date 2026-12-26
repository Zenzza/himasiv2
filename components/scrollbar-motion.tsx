"use client";

import { useEffect } from "react";
import { animateScrollbar } from "@/lib/utils/scrollbar";

export default function ScrollbarMotion() {
  useEffect(() => animateScrollbar(), []);
  return null;
}
