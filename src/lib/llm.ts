import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import type {
  TailoredCoverLetterContent,
  TailoredResumeContent,
} from "@/lib/types";

// Single entry point for all LLM calls in the app. Keeping the provider
// behind this module means swapping models/providers later only touches
// this file, not the callers in src/server/documents/*.

const resumeSchema = z.object({
  fullName: z.string(),
  email: z.string(),
  phone: z.string().optional(),
  location: z.string().optional(),
  summary: z.string(),
  skills: z.array(z.string()),
  experience: z.array(
    z.object({
      company: z.string(),
      title: z.string(),
      location: z.string().optional(),
      startDate: z.string(),
      endDate: z.string().optional(),
      bullets: z.array(z.string()),
    })
  ),
  education: z.array(
    z.object({
      school: z.string(),
      degree: z.string(),
      field: z.string().optional(),
      startDate: z.string().optional(),
      endDate: z.string().optional(),
    })
  ),
  links: z
    .object({
      linkedin: z.string().optional(),
      github: z.string().optional(),
      portfolio: z.string().optional(),
    })
    .optional(),
});

const coverLetterSchema = z.object({
  fullName: z.string(),
  email: z.string(),
  phone: z.string().optional(),
  date: z.string(),
  company: z.string(),
  jobTitle: z.string(),
  body: z.array(z.string()),
});

function getClient() {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      "ANTHROPIC_API_KEY is not set. Add it to .env to enable document tailoring."
    );
  }
  return new Anthropic({ apiKey });
}

function extractJson(text: string): unknown {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) {
    throw new Error("LLM response did not contain a JSON object");
  }
  return JSON.parse(match[0]);
}

const extractedProfileSchema = z.object({
  fullName: z.string(),
  email: z.string(),
  phone: z.string().optional(),
  location: z.string().optional(),
  summary: z.string().optional(),
  skills: z.array(z.string()),
  experienceJson: z.array(
    z.object({
      company: z.string(),
      title: z.string(),
      location: z.string().optional(),
      startDate: z.string(),
      endDate: z.string().optional(),
      bullets: z.array(z.string()),
    })
  ),
  educationJson: z.array(
    z.object({
      school: z.string(),
      degree: z.string(),
      field: z.string().optional(),
      startDate: z.string().optional(),
      endDate: z.string().optional(),
    })
  ),
  linksJson: z
    .object({
      linkedin: z.string().optional(),
      github: z.string().optional(),
      portfolio: z.string().optional(),
    })
    .optional(),
});

export type ExtractedProfile = z.infer<typeof extractedProfileSchema>;

export async function extractProfileFromResumeText(
  resumeText: string
): Promise<ExtractedProfile> {
  const client = getClient();
  const message = await client.messages.create({
    model: "claude-sonnet-5",
    max_tokens: 2048,
    system:
      "You extract structured profile data from raw resume text. Only use information " +
      "actually present in the text; never invent employers, dates, or skills. If a field " +
      "isn't present, omit it (for optional fields) or make a reasonable best-effort read " +
      "for required fields. Respond with ONLY a JSON object matching the given shape, no " +
      "prose, no markdown fences.",
    messages: [
      {
        role: "user",
        content: JSON.stringify({
          instructions:
            "Return JSON: { fullName, email, phone?, location?, summary?, skills[], " +
            "experienceJson: [{company,title,location?,startDate,endDate?,bullets[]}], " +
            "educationJson: [{school,degree,field?,startDate?,endDate?}], " +
            "linksJson?: {linkedin?,github?,portfolio?} }",
          resumeText,
        }),
      },
    ],
  });

  const textBlock = message.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("LLM did not return a text response");
  }
  return extractedProfileSchema.parse(extractJson(textBlock.text));
}

interface ProfileInput {
  fullName: string;
  email: string;
  phone?: string | null;
  location?: string | null;
  summary?: string | null;
  skills: string[];
  experienceJson: unknown;
  educationJson: unknown;
  linksJson?: unknown;
}

interface JobInput {
  title: string;
  company: string;
  descriptionRaw: string;
}

export async function generateTailoredResume(
  profile: ProfileInput,
  job: JobInput
): Promise<TailoredResumeContent> {
  const client = getClient();
  const message = await client.messages.create({
    model: "claude-sonnet-5",
    max_tokens: 2048,
    system:
      "You tailor a candidate's resume content to a specific job description. " +
      "Reorder and rephrase existing experience/skills to emphasize relevance to the job; " +
      "never invent employers, titles, dates, or skills the candidate does not have. " +
      "Respond with ONLY a JSON object matching the given shape, no prose, no markdown fences.",
    messages: [
      {
        role: "user",
        content: JSON.stringify({
          instructions:
            "Return JSON: { fullName, email, phone?, location?, summary, skills[], " +
            "experience: [{company,title,location?,startDate,endDate?,bullets[]}], " +
            "education: [{school,degree,field?,startDate?,endDate?}], links?: {linkedin?,github?,portfolio?} }",
          candidateProfile: profile,
          targetJob: job,
        }),
      },
    ],
  });

  const textBlock = message.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("LLM did not return a text response");
  }
  return resumeSchema.parse(extractJson(textBlock.text));
}

export async function generateTailoredCoverLetter(
  profile: ProfileInput,
  job: JobInput
): Promise<TailoredCoverLetterContent> {
  const client = getClient();
  const message = await client.messages.create({
    model: "claude-sonnet-5",
    max_tokens: 1024,
    system:
      "You write a concise, specific cover letter (3-4 short paragraphs) connecting the " +
      "candidate's real experience to the target job. Do not invent facts. " +
      "Respond with ONLY a JSON object matching the given shape, no prose, no markdown fences.",
    messages: [
      {
        role: "user",
        content: JSON.stringify({
          instructions:
            "Return JSON: { fullName, email, phone?, date, company, jobTitle, body: string[] } " +
            "where body is an array of paragraph strings and date is today's date, human readable.",
          candidateProfile: profile,
          targetJob: job,
        }),
      },
    ],
  });

  const textBlock = message.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("LLM did not return a text response");
  }
  return coverLetterSchema.parse(extractJson(textBlock.text));
}
