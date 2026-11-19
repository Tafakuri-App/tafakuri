import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Tafakuri - Maarifa ya Kiislamu",
    short_name: "Tafakuri",
    description: "Soma Qur'ani, Hadith, Dua na vitabu vya Kiislamu kwa Kiswahili",
    start_url: "/",
    display: "standalone",
    background_color: "#F1F4EE",
    theme_color: "#0B5D4B",
    icons: [
      { src: "/web-app-manifest-192x192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/web-app-manifest-192x192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/web-app-manifest-512x512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/web-app-manifest-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }
}
