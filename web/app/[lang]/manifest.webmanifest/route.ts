// The web app manifest for clients: with it, phones can keep Health Reset Path on the home screen
// and open it like an app, full screen, straight into the client's own page.
// One per language, so the app opens in the language the client chose. Linked from ../layout.tsx.
import { DICTS, LANGS, isLang } from "@/lib/i18n";
import { APP_ICONS, manifestResponse } from "@/lib/app-icons";

export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export async function GET(_request: Request, { params }: RouteContext<"/[lang]/manifest.webmanifest">) {
  const { lang } = await params;
  if (!isLang(lang)) return new Response("Not found", { status: 404 });
  return manifestResponse({
    id: "/app", // the same app in every language
    name: "Health Reset Path",
    short_name: "Health Reset",
    description: DICTS[lang].meta.description,
    lang,
    start_url: `/${lang}/app`,
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#000000",
    categories: ["health", "medical", "lifestyle"],
    icons: APP_ICONS,
  });
}
