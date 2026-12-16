import { Before, Given, When, Then } from "@badeball/cypress-cucumber-preprocessor";
import { generateIban } from "./support/commands";

let defaultTransferData = {};

function submitTransferWith(overrides) {
  cy.fillTransferForm({
    ...defaultTransferData,
    ...overrides,
  });
  cy.submitTransferForm();
}

Before(() => {
  cy.fixture("transferData").then((data) => {
    defaultTransferData = { ...data.validTransfer };
  });
});

Given("the bank transfer API is monitored", () => {
  cy.intercept("POST", "/api/transfers").as("createTransfer");
});

Given("I am logged in as {string}", (role) => {
  cy.loginAs(role);
});

Given("I navigate to the bank transfer creation form", () => {
  cy.visit("/transfers/new");
  cy.transferElement("form").should("be.visible");
});

When("I visit the transfers dashboard", () => {
  cy.visit("/transfers");
});

When("I attempt to access the bank transfer creation form directly", () => {
  cy.visit("/transfers/new", { failOnStatusCode: false });
});

Then("the {string} transfer mode is selected by default", (mode) => {
  const radioKey = mode === "Instant" ? "instantModeRadio" : "scheduledModeRadio";
  cy.transferElement(radioKey).should("be.checked");
});

Then("the transfer date field is not visible", () => {
  cy.transferElement("transferDateInput").should("not.exist");
});

When("I fill in the bank transfer form with valid details:", (dataTable) => {
  const formValues = dataTable.rowsHash();
  cy.fillTransferForm(formValues);
});

When("I submit a transfer with {string} set to {string}", (field, value) => {
  submitTransferWith({ [field]: value });
});

When("I submit a transfer with amount {string}", (amount) => {
  submitTransferWith({ amount });
});

When("I submit a transfer with an IBAN of length {int}", (length) => {
  submitTransferWith({ iban: generateIban(length) });
});

When("I submit a scheduled transfer for {string}", (relativeDate) => {
  submitTransferWith({ mode: "Scheduled", transferDate: relativeDate });
});

When("I submit the bank transfer form", () => {
  cy.submitTransferForm();
});

Then("the transfer should be submitted successfully", () => {
  cy.wait("@createTransfer").its("response.statusCode").should("eq", 201);
});

Then("a confirmation message should be displayed", () => {
  cy.transferElement("successBanner")
    .should("be.visible")
    .and("contain.text", "Bank transfer created successfully");
});

Then("the create transfer action should not be available", () => {
  cy.transferElement("newTransferButton").should("not.exist");
});

Then("an access denied message should be displayed", () => {
  cy.transferElement("accessDeniedMessage")
    .should("be.visible")
    .and("contain.text", "Access denied");
});

Then("the transfer should not be submitted", () => {
  cy.get("@createTransfer.all").should("have.length", 0);
});

Then("a validation error should be shown for {string}", (field) => {
  cy.transferElement("fieldError", field).should("be.visible").and("not.be.empty");
});

Then("the transfer outcome should be {string}", (expectedOutcome) => {
  if (expectedOutcome === "accepted") {
    cy.wait("@createTransfer").its("response.statusCode").should("eq", 201);
    cy.transferElement("successBanner").should("be.visible");
  } else if (expectedOutcome === "rejected") {
    cy.get("@createTransfer.all").should("have.length", 0);
    cy.transferElement("visibleFieldErrors").filter(":visible").should("have.length.at.least", 1);
  } else {
    throw new Error(`Unknown expected outcome: ${expectedOutcome}`);
  }
});
