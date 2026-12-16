"use client";

import { modulePreviews } from "@/app/(landing)/_components/module-previews";
import type { ModuleId } from "@/shared/platform/modules";

/** The landing page's example screen for a module, reused on its feature page. */
export function FeaturePreview({ id }: { id: ModuleId }) {
  const Preview = modulePreviews[id];
  return <Preview />;
}
