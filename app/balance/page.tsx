import type { Metadata } from "next";
import { BalanceScreen } from "@/components/balance-screen";

export const metadata: Metadata = { title: "Balance — Ballast" };

export default function BalancePage() {
  return <BalanceScreen />;
}
