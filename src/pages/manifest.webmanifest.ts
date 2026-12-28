// Manifeste de l'application web (installable sur Android) : généré au build pour tenir compte de la base du site.
import type { APIRoute } from "astro";

export const GET: APIRoute = () => {
  const base = import.meta.env.BASE_URL.replace(/\/?$/, "/");
  const manifeste = {
    name: "Mon guide politique",
    short_name: "Guide politique",
    description: "Comprendre, voter, choisir : un guide neutre et sourcé de la vie démocratique française.",
    lang: "fr",
    id: base,
    start_url: base,
    scope: base,
    display: "standalone",
    background_color: "#f4f6fb",
    theme_color: "#14286b",
    categories: ["news", "education", "politics"],
    icons: [
      { src: `${base}icones/icone-192.png`, sizes: "192x192", type: "image/png", purpose: "any" },
      { src: `${base}icones/icone-512.png`, sizes: "512x512", type: "image/png", purpose: "any" },
      { src: `${base}icones/icone-maskable-512.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
  return new Response(JSON.stringify(manifeste, null, 2), { headers: { "Content-Type": "application/manifest+json" } });
};
