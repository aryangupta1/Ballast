import type { Metadata } from "next";
import { CommitmentsList } from "@/components/commitments-list";

export const metadata: Metadata = { title: "Commitments — Ballast" };

export default function CommitmentsPage() {
  return <CommitmentsList />;
}
