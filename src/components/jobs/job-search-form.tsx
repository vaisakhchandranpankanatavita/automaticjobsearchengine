"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function JobSearchForm() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setMessage(null);

    const res = await fetch("/api/jobs/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, location: location || undefined }),
    });
    const data = await res.json();

    if (!res.ok) {
      setMessage(data.error?.message ?? data.error ?? "Failed to start search");
      return;
    }
    setMessage(
      "Scrape started in the background — refresh the Runs page or come back here shortly to see new jobs."
    );
    startTransition(() => router.refresh());
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex-1">
        <label className="mb-1 block text-xs font-medium text-neutral-600">Query</label>
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. frontend engineer"
          required
        />
      </div>
      <div className="flex-1">
        <label className="mb-1 block text-xs font-medium text-neutral-600">Location</label>
        <Input
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="e.g. Remote"
        />
      </div>
      <Button type="submit" disabled={isPending}>
        {isPending ? "Starting…" : "Run search"}
      </Button>
      {message && <p className="text-xs text-neutral-500 sm:ml-3">{message}</p>}
    </form>
  );
}
