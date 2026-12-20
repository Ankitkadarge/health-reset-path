// The web app manifest for staff: lets coordinators and clinicians keep the staff pages on a
// phone's home screen or a computer's app list, separate from the client app. Linked from ../layout.tsx.
import { APP_ICONS, manifestResponse } from "@/lib/app-icons";

export function GET() {
  return manifestResponse({
    id: "/staff",
    name: "Health Reset Path Staff",
    short_name: "HRP Staff",
    description: "Sign-ups, plans waiting for a clinician, today's board and alerts.",
    lang: "en",
    start_url: "/staff",
    scope: "/staff",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#000000",
    icons: APP_ICONS,
  });
}
