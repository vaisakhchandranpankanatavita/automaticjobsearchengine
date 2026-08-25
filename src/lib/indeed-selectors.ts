// Centralized Indeed CSS/text selectors used by the scraper and auto-apply
// modules. Indeed changes its markup periodically without notice — when
// scraping or Easy Apply breaks, this is the first file to check and fix.

export const indeedSelectors = {
  // As of 2026-08, a real listing's per-job wrapper is div.cardOutline.tapItem.
  // (job_seen_beacon / td.resultContent / [data-testid="slider_item"] are all
  // nested *inside* that same wrapper — matching them separately triple-counts
  // every listing, and slider_item also picks up unrelated "related jobs"
  // carousel widgets mixed into the results page.)
  searchResultCard: "div.cardOutline.tapItem",
  // The title is now an <h3 class="jobTitle">, with the link carrying class
  // "jcs-JobTitle" rather than a data-testid. Old selectors kept as fallback.
  cardTitleLink: 'h3.jobTitle a, a.jcs-JobTitle, h2.jobTitle a, a[data-testid="job-title"]',
  cardCompany: '[data-testid="company-name"]',
  cardLocation: '[data-testid="text-location"]',
  cardSalary: '[data-testid="attribute_snippet_testid"]',
  cardEasyApplyBadge: '[data-testid="easyApply"], .indeedApplyButton',
  nextPageLink: 'a[data-testid="pagination-page-next"]',

  jobDescription: '#jobDescriptionText, [data-testid="jobsearch-JobComponent-description"]',
  jobTitleHeader: 'h1.jobsearch-JobInfoHeader-title, h1[data-testid="jobsearch-JobInfoHeader-title"]',

  easyApplyButton: '#indeedApplyButton, button[aria-label*="Apply now" i]',
  easyApplyIframe: 'iframe[id^="indeedapply-modal-iframe"]',
  easyApplyContinueButton: 'button[aria-label="Continue" i], button:has-text("Continue")',
  easyApplySubmitButton: 'button:has-text("Submit application"), button[aria-label="Submit your application" i]',
  easyApplyResumeUploadInput: 'input[type="file"]',
  easyApplyTextInputs: 'input[type="text"], input[type="tel"], input[type="email"]',
  easyApplyQuestionLabel: "label",
} as const;
