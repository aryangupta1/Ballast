import type { Metadata } from "next";
import { Styleguide } from "./styleguide";

export const metadata: Metadata = {
  title: "Styleguide — Ballast",
  description: "Design system proof: tokens, type, the ballast meter, floor lines, the throw switch and tally marks.",
};

export default function StyleguidePage() {
  return <Styleguide />;
}
