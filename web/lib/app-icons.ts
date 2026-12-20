// Home-screen icons for the installed app, made from the founder's logo on white (see public/icons).
// "maskable" keeps the whole logo inside the safe circle, so Android can crop it to any shape.
import type { MetadataRoute } from "next";

export const APP_ICONS: MetadataRoute.Manifest["icons"] = [
  { src: "/icons/app-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
  { src: "/icons/app-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
  { src: "/icons/app-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
];

/** A web app manifest as a response, with the content type browsers expect. */
export function manifestResponse(manifest: MetadataRoute.Manifest) {
  return new Response(JSON.stringify(manifest), {
    headers: { "Content-Type": "application/manifest+json; charset=utf-8" },
  });
}
