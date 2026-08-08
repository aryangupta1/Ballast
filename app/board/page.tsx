import type { Metadata } from "next";
import { DayBoard } from "@/components/board/day-board";

export const metadata: Metadata = { title: "Board — Ballast" };

export default function BoardPage() {
  return <DayBoard />;
}
