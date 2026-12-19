import { Suspense } from "react";
import { ClientView } from "./ClientView";

// The AI draft can take a few minutes.
export const maxDuration = 300;

export default function ClientPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <ClientView />
    </Suspense>
  );
}
