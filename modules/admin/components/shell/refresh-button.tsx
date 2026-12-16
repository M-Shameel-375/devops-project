"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { refreshAdminData } from "@/modules/admin/lib/admin-api";
import { cn } from "@/lib/utils";

const MIN_SPIN_MS = 600;

/** Reloads the current page's data without reloading the page. */
export function RefreshButton() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);

  async function refresh() {
    setRefreshing(true);
    router.refresh();
    await Promise.all([refreshAdminData(), new Promise((resolve) => window.setTimeout(resolve, MIN_SPIN_MS))]);
    setRefreshing(false);
  }

  return (
    <Button
      aria-label={refreshing ? "Refreshing data" : "Refresh data"}
      disabled={refreshing}
      onClick={() => void refresh()}
      size="icon"
      title="Refresh data"
      type="button"
      variant="ghost"
    >
      <RefreshCw className={cn(refreshing && "animate-spin")} size={17} />
    </Button>
  );
}
