import { launchChromium } from "@/lib/playwright-browser";
import { runEasyApply } from "./indeed-easy-apply";
import type { ApplicantProfile } from "./form-filler";
import type { FieldFillResult } from "./form-filler";

export interface ApplySessionResult {
  flowType: "indeed_easy_apply" | "external_ats";
  stepsLog: FieldFillResult[];
  screenshotBuffer: Buffer | null;
  submitted: boolean;
  requiresReview: boolean;
  errorMessage?: string;
}

export async function runApplySession(params: {
  jobUrl: string;
  profile: ApplicantProfile;
  resumeFilePath: string;
  autoSubmit: boolean;
}): Promise<ApplySessionResult> {
  const { jobUrl, profile, resumeFilePath, autoSubmit } = params;
  const browser = await launchChromium({ headless: true });

  try {
    const page = await browser.newPage();
    await page.goto(jobUrl, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);

    const easyApplyResult = await runEasyApply({ page, profile, resumeFilePath, autoSubmit });

    if (!easyApplyResult.attempted) {
      return {
        flowType: "external_ats",
        stepsLog: [],
        screenshotBuffer: await page.screenshot({ fullPage: true }).catch(() => null),
        submitted: false,
        requiresReview: true,
        errorMessage:
          "No Easy Apply button found — this listing likely redirects to an external application system. Apply manually using the generated documents.",
      };
    }

    return {
      flowType: "indeed_easy_apply",
      stepsLog: easyApplyResult.stepsLog,
      screenshotBuffer: easyApplyResult.screenshotBuffer,
      submitted: easyApplyResult.submitted,
      requiresReview: !easyApplyResult.submitted,
      errorMessage: easyApplyResult.reachedSubmitStep
        ? undefined
        : "Automation could not reach the final submit step — review manually.",
    };
  } finally {
    await browser.close();
  }
}
