"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function ApplyActions({
  applicationId,
  hasResume,
  latestRunNeedsReview,
}: {
  applicationId: string;
  hasResume: boolean;
  latestRunNeedsReview: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState<"start" | "confirm" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function trigger(confirm: boolean) {
    setLoading(confirm ? "confirm" : "start");
    setError(null);
    try {
      const res = await fetch(`/api/applications/${applicationId}/apply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(typeof data.error === "string" ? data.error : "Failed to start auto-apply");
        return;
      }
      router.refresh();
    } finally {
      setLoading(null);
    }
  }

  if (!hasResume) {
    return (
      <p className="text-xs text-neutral-500">
        Generate documents before running auto-apply.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Button onClick={() => trigger(false)} disabled={loading !== null}>
          {loading === "start" ? "Filling form…" : "Auto-fill application"}
        </Button>
        {latestRunNeedsReview && (
          <Button
            variant="outline"
            onClick={() => trigger(true)}
            disabled={loading !== null}
          >
            {loading === "confirm" ? "Submitting…" : "Confirm & submit"}
          </Button>
        )}
      </div>
      <p className="text-xs text-neutral-500">
        Auto-fill runs Playwright against the Indeed Easy Apply flow and pauses before the
        final submit for you to review. Non-Easy-Apply listings need manual submission.
      </p>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
