import type { Page, Frame } from "playwright";
import { indeedSelectors } from "@/lib/indeed-selectors";
import { matchFieldValue, type ApplicantProfile, type FieldFillResult } from "./form-filler";

const MAX_STEPS = 6;

async function getApplyContext(page: Page): Promise<Page | Frame> {
  const iframe = await page.$(indeedSelectors.easyApplyIframe);
  if (!iframe) return page;
  const frame = await iframe.contentFrame();
  return frame ?? page;
}

async function fillVisibleTextFields(
  context: Page | Frame,
  profile: ApplicantProfile
): Promise<FieldFillResult[]> {
  const results: FieldFillResult[] = [];
  const inputs = await context.$$(indeedSelectors.easyApplyTextInputs);

  for (const input of inputs) {
    const isVisible = await input.isVisible().catch(() => false);
    if (!isVisible) continue;

    const existingValue = await input.inputValue().catch(() => "");
    if (existingValue) continue;

    const label = await resolveLabelForInput(context, input);
    const match = matchFieldValue(label ?? "", profile);
    if (match.valueFilled) {
      await input.fill(match.valueFilled).catch(() => null);
    }
    results.push(match);
  }
  return results;
}

async function resolveLabelForInput(
  context: Page | Frame,
  input: Awaited<ReturnType<Page["$"]>>
): Promise<string | null> {
  if (!input) return null;
  const id = await input.getAttribute("id");
  if (id) {
    const label = await context
      .$eval(`label[for="${id}"]`, (el) => el.textContent?.trim() ?? null)
      .catch(() => null);
    if (label) return label;
  }
  const ariaLabel = await input.getAttribute("aria-label");
  if (ariaLabel) return ariaLabel;
  const placeholder = await input.getAttribute("placeholder");
  return placeholder;
}

export interface EasyApplyResult {
  attempted: boolean;
  stepsLog: FieldFillResult[];
  screenshotBuffer: Buffer | null;
  submitted: boolean;
  reachedSubmitStep: boolean;
}

export async function runEasyApply(params: {
  page: Page;
  profile: ApplicantProfile;
  resumeFilePath: string;
  autoSubmit: boolean;
}): Promise<EasyApplyResult> {
  const { page, profile, resumeFilePath, autoSubmit } = params;

  const applyButton = await page.$(indeedSelectors.easyApplyButton);
  if (!applyButton) {
    return { attempted: false, stepsLog: [], screenshotBuffer: null, submitted: false, reachedSubmitStep: false };
  }

  await applyButton.click();
  await page.waitForTimeout(2000);

  const stepsLog: FieldFillResult[] = [];
  let reachedSubmitStep = false;
  let submitted = false;

  for (let step = 0; step < MAX_STEPS; step++) {
    const context = await getApplyContext(page);

    const fileInput = await context.$(indeedSelectors.easyApplyResumeUploadInput);
    if (fileInput) {
      await fileInput.setInputFiles(resumeFilePath).catch(() => null);
      stepsLog.push({ label: "resume upload", matchedRule: true, valueFilled: resumeFilePath });
    }

    const textResults = await fillVisibleTextFields(context, profile);
    stepsLog.push(...textResults);

    const submitButton = await context.$(indeedSelectors.easyApplySubmitButton);
    if (submitButton) {
      reachedSubmitStep = true;
      break;
    }

    const continueButton = await context.$(indeedSelectors.easyApplyContinueButton);
    if (!continueButton) break;
    await continueButton.click().catch(() => null);
    await page.waitForTimeout(1500);
  }

  const screenshotBuffer = await page.screenshot({ fullPage: true }).catch(() => null);

  if (reachedSubmitStep && autoSubmit) {
    const context = await getApplyContext(page);
    const submitButton = await context.$(indeedSelectors.easyApplySubmitButton);
    if (submitButton) {
      await submitButton.click().catch(() => null);
      await page.waitForTimeout(2000);
      submitted = true;
    }
  }

  return { attempted: true, stepsLog, screenshotBuffer, submitted, reachedSubmitStep };
}
