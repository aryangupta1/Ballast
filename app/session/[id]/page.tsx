import type { Metadata } from "next";
import { SessionScreen } from "@/components/session/session-screen";

export const metadata: Metadata = { title: "Session — Ballast" };

export default async function SessionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <SessionScreen id={id} />;
}
