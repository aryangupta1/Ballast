import type { Metadata } from "next";
import { PageHeader } from "@/components/app-shell";
import { CommitmentBuilder } from "@/components/commitment-builder";

export const metadata: Metadata = { title: "New commitment — Ballast" };

export default function NewCommitmentPage() {
  return (
    <>
      <PageHeader title="New commitment" meta="a sentence, not a wish" />
      <CommitmentBuilder />
    </>
  );
}
