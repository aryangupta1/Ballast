import type { Metadata } from "next";
import { CommitmentDetail } from "@/components/commitment-detail";

export const metadata: Metadata = { title: "Commitment — Ballast" };

export default async function CommitmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CommitmentDetail id={id} />;
}
