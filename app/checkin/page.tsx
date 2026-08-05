import type { Metadata } from "next";
import { CheckInScreen } from "@/components/checkin-screen";

export const metadata: Metadata = { title: "Check in — Ballast" };

export default function CheckInPage() {
  return <CheckInScreen />;
}
