import { Suspense } from "react";

import { Settings } from "@/features/settings/settings";

export default function SettingsPage() {
  // `useSearchParams` (deep-linking to a tab) requires a Suspense boundary in static export.
  return (
    <Suspense>
      <Settings />
    </Suspense>
  );
}
