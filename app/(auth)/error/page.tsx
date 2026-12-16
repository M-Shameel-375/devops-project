import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function Page() {
  return (
    <div className="grid gap-2.5">
      <Button asChild className="h-11">
        <Link href="/forgot-password">Request a new link</Link>
      </Button>
      <Button asChild className="h-11" variant="outline">
        <Link href="/login">Back to sign in</Link>
      </Button>
    </div>
  );
}
