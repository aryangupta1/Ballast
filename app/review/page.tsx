import type { Metadata } from "next";
import { ReviewScreen } from "@/components/review-screen";

export const metadata: Metadata = { title: "Review — Ballast" };

export default function ReviewPage() {
  return <ReviewScreen />;
}
