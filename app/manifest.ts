import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ballast",
    short_name: "Ballast",
    description:
      "A load balancer for a life with three engines running — capacity, floors and weekly quotas across body, mind and work.",
    start_url: "/board",
    display: "standalone",
    background_color: "#15181a",
    theme_color: "#15181a",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
