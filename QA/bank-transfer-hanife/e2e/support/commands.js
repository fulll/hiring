const SELECTORS = {
  newTransferButton: '[data-testid="new-transfer-cta"]',
  accessDeniedMessage: '[data-testid="access-denied-message"]',
  form: '[data-testid="transfer-form"]',
  beneficiaryNameInput: '[data-testid="beneficiary-name-input"]',
  ibanInput: '[data-testid="iban-input"]',
  labelInput: '[data-testid="label-input"]',
  amountInput: '[data-testid="amount-input"]',
  instantModeRadio: '[data-testid="transfer-mode-instant"]',
  scheduledModeRadio: '[data-testid="transfer-mode-scheduled"]',
  transferDateInput: '[data-testid="transfer-date-input"]',
  submitButton: '[data-testid="submit-transfer-btn"]',
  successBanner: '[data-testid="transfer-success-banner"]',
  fieldError: (fieldName) => `[data-testid="field-error-${fieldName}"]`,
  visibleFieldErrors: '[data-testid^="field-error-"]',
};

/**
 * Converts a relative date label (e.g. "tomorrow", "today + 90 days") into YYYY-MM-DD.
 */
export function getDynamicDate(dateLabel) {
  const text = dateLabel.trim().toLowerCase();
  let daysToAdd = 0;

  if (text === "today") {
    daysToAdd = 0;
  } else if (text === "tomorrow") {
    daysToAdd = 1;
  } else if (text === "yesterday") {
    daysToAdd = -1;
  } else {
    const match = text.match(/^today\s*([+-])\s*(\d+)\s*days?$/);
    if (!match) {
      throw new Error(`Unknown date label: ${dateLabel}`);
    }
    daysToAdd = match[1] === "-" ? -Number(match[2]) : Number(match[2]);
  }

  const date = new Date();
  date.setDate(date.getDate() + daysToAdd);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Creates a simple alphanumeric IBAN of the requested length for boundary tests.
 */
export function generateIban(length) {
  return ("FR76" + "1".repeat(40)).slice(0, length);
}

function typeInto(selector, value) {
  const input = cy.get(selector).clear();
  if (value !== "") {
    input.type(value);
  }
}

Cypress.Commands.add("transferElement", (key, arg) => {
  const entry = SELECTORS[key];
  if (!entry) {
    throw new Error(`Unknown transfer selector key: ${key}`);
  }
  const selector = typeof entry === "function" ? entry(arg) : entry;
  return cy.get(selector);
});

Cypress.Commands.add("loginAs", (role) => {
  cy.fixture("transferData").then((data) => {
    const user = data.users[role];
    if (!user) {
      throw new Error(`Role not found in transferData fixture: ${role}`);
    }

    cy.request("POST", "/api/auth/login", {
      email: user.email,
      role: user.role,
    }).then((response) => {
      expect(response.status).to.eq(200);
    });
  });
});

Cypress.Commands.add("fillTransferForm", (transferData) => {
  if (transferData.beneficiaryName !== undefined) {
    typeInto(SELECTORS.beneficiaryNameInput, transferData.beneficiaryName);
  }

  if (transferData.iban !== undefined) {
    typeInto(SELECTORS.ibanInput, transferData.iban);
  }

  if (transferData.label !== undefined) {
    typeInto(SELECTORS.labelInput, transferData.label);
  }

  if (transferData.amount !== undefined) {
    typeInto(SELECTORS.amountInput, transferData.amount);
  }

  if (transferData.mode === "Instant") {
    cy.get(SELECTORS.instantModeRadio).check();
  } else if (transferData.mode === "Scheduled") {
    cy.get(SELECTORS.scheduledModeRadio).check();
    if (transferData.transferDate !== undefined) {
      const formattedDate = getDynamicDate(transferData.transferDate);
      cy.get(SELECTORS.transferDateInput)
        .should("be.visible")
        .clear()
        .type(formattedDate);
    }
  }
});

Cypress.Commands.add("submitTransferForm", () => {
  cy.get(SELECTORS.submitButton).click();
});
