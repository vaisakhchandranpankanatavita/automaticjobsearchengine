"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export interface ProfileFormValues {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  summary: string;
  skills: string;
  experienceJson: string;
  educationJson: string;
  linksJson: string;
}

export function ProfileForm({ initial }: { initial: ProfileFormValues }) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [parseNotice, setParseNotice] = useState<string | null>(null);

  function set<K extends keyof ProfileFormValues>(key: K, value: ProfileFormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  async function handleResumeUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setParsing(true);
    setError(null);
    setParseNotice(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/profile/parse-resume", { method: "POST", body });
      const data = await res.json();
      if (!res.ok) {
        setError(typeof data.error === "string" ? data.error : "Failed to parse resume");
        return;
      }

      const p = data.profile;
      setValues({
        fullName: p.fullName ?? "",
        email: p.email ?? "",
        phone: p.phone ?? "",
        location: p.location ?? "",
        summary: p.summary ?? "",
        skills: Array.isArray(p.skills) ? p.skills.join(", ") : "",
        experienceJson: JSON.stringify(p.experienceJson ?? [], null, 2),
        educationJson: JSON.stringify(p.educationJson ?? [], null, 2),
        linksJson: p.linksJson ? JSON.stringify(p.linksJson, null, 2) : "",
      });
      setParseNotice(
        "Resume parsed — review the fields below, then click Save profile to keep them."
      );
    } finally {
      setParsing(false);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    let experienceJson: unknown;
    let educationJson: unknown;
    let linksJson: unknown;
    try {
      experienceJson = JSON.parse(values.experienceJson || "[]");
      educationJson = JSON.parse(values.educationJson || "[]");
      linksJson = values.linksJson ? JSON.parse(values.linksJson) : undefined;
    } catch {
      setError("Experience, education, and links must be valid JSON.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: values.fullName,
          email: values.email,
          phone: values.phone || undefined,
          location: values.location || undefined,
          summary: values.summary || undefined,
          skills: values.skills.split(",").map((s) => s.trim()).filter(Boolean),
          experienceJson,
          educationJson,
          linksJson,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(JSON.stringify(data.error));
        return;
      }
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="rounded-md border border-dashed border-neutral-300 bg-neutral-50 p-4">
        <label className="mb-1 block text-xs font-medium text-neutral-600">
          Upload a resume to auto-fill this form (.pdf or .docx)
        </label>
        <input
          type="file"
          accept=".pdf,.docx"
          disabled={parsing}
          onChange={handleResumeUpload}
          className="block text-sm text-neutral-700 file:mr-3 file:rounded-md file:border-0 file:bg-neutral-900 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-white"
        />
        {parsing && <p className="mt-2 text-xs text-neutral-500">Parsing resume…</p>}
        {parseNotice && <p className="mt-2 text-xs text-emerald-700">{parseNotice}</p>}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-neutral-600">Full name</label>
          <Input value={values.fullName} onChange={(e) => set("fullName", e.target.value)} required />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-neutral-600">Email</label>
          <Input type="email" value={values.email} onChange={(e) => set("email", e.target.value)} required />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-neutral-600">Phone</label>
          <Input value={values.phone} onChange={(e) => set("phone", e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-neutral-600">Location</label>
          <Input value={values.location} onChange={(e) => set("location", e.target.value)} />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-neutral-600">Summary</label>
        <Textarea rows={3} value={values.summary} onChange={(e) => set("summary", e.target.value)} />
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-neutral-600">
          Skills (comma separated)
        </label>
        <Input value={values.skills} onChange={(e) => set("skills", e.target.value)} />
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-neutral-600">
          Experience (JSON array of {"{"}company,title,location,startDate,endDate,bullets[]{"}"})
        </label>
        <Textarea
          rows={8}
          className="font-mono text-xs"
          value={values.experienceJson}
          onChange={(e) => set("experienceJson", e.target.value)}
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-neutral-600">
          Education (JSON array of {"{"}school,degree,field,startDate,endDate{"}"})
        </label>
        <Textarea
          rows={4}
          className="font-mono text-xs"
          value={values.educationJson}
          onChange={(e) => set("educationJson", e.target.value)}
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-neutral-600">
          Links (JSON object, optional: linkedin, github, portfolio)
        </label>
        <Textarea
          rows={2}
          className="font-mono text-xs"
          value={values.linksJson}
          onChange={(e) => set("linksJson", e.target.value)}
        />
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}

      <div>
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save profile"}
        </Button>
      </div>
    </form>
  );
}
