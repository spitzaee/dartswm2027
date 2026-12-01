import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DartsWM2027 Tippspiel",
    short_name: "DartsWM2027",
    description: "Das Darts-WM-Tippspiel für die Kollegenrunde",
    start_url: "/",
    display: "standalone",
    background_color: "#141415",
    theme_color: "#141415",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
