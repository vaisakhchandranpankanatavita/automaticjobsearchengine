// Centralized Indeed CSS/text selectors used by the scraper and auto-apply
// modules. Indeed changes its markup periodically without notice — when
// scraping or Easy Apply breaks, this is the first file to check and fix.

export const indeedSelectors = {
  searchResultCard: 'div.job_seen_beacon, td.resultContent, [data-testid="slider_item"]',
  cardTitleLink: 'h2.jobTitle a, a[data-testid="job-title"]',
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
