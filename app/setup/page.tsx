import type { Metadata } from "next";
import { SetupScreen } from "@/components/setup-screen";

export const metadata: Metadata = { title: "Setup — Ballast" };

export default function SetupPage() {
  return <SetupScreen />;
}
