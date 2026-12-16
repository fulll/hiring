@transfer
Feature: Bank Transfer Creation
  As an authorized user on the internal banking platform
  I want to create instant or scheduled bank transfers with strict input validation
  So that only valid transfers from authorized roles are processed

  Background:
    Given the bank transfer API is monitored

  @happy-path
  Scenario: Administrator creates an instant bank transfer (default mode)
    Given I am logged in as "Administrator"
    And I navigate to the bank transfer creation form
    Then the "Instant" transfer mode is selected by default
    And the transfer date field is not visible
    When I fill in the bank transfer form with valid details:
      | field           | value                       |
      | beneficiaryName | Acme Supplies SAS           |
      | iban            | FR7630006000011234567890189 |
      | label           | Invoice2026001              |
      | amount          | 1500.50                     |
    And I submit the bank transfer form
    Then the transfer should be submitted successfully
    And a confirmation message should be displayed

  @happy-path @date
  Scenario: Purchase Manager creates a scheduled bank transfer for tomorrow
    Given I am logged in as "Purchase Manager"
    And I navigate to the bank transfer creation form
    When I fill in the bank transfer form with valid details:
      | field           | value                       |
      | beneficiaryName | Beta Logistics Ltd          |
      | iban            | DE89370400440532013000      |
      | label           | MonthlyRetainerFeb          |
      | amount          | 4250.00                     |
      | mode            | Scheduled                   |
      | transferDate    | tomorrow                    |
    And I submit the bank transfer form
    Then the transfer should be submitted successfully
    And a confirmation message should be displayed

  @rbac
  Scenario: Non-authorized role cannot access or trigger bank transfer creation
    Given I am logged in as "Viewer"
    When I visit the transfers dashboard
    Then the create transfer action should not be available
    When I attempt to access the bank transfer creation form directly
    Then an access denied message should be displayed

  @validation
  Scenario Outline: Invalid field inputs are rejected before transfer creation
    Given I am logged in as "Administrator"
    And I navigate to the bank transfer creation form
    When I submit a transfer with "<field>" set to "<invalid_value>"
    Then the transfer should not be submitted
    And a validation error should be shown for "<field>"

    Examples:
      | field           | invalid_value |
      | beneficiaryName |               |
      | label           | Invoice@2026! |
      | iban            | FR76!@#$12345 |
      | amount          | 0             |

  @boundary
  Scenario Outline: Amount boundary validation (0.01 to 100,000)
    Given I am logged in as "Administrator"
    And I navigate to the bank transfer creation form
    When I submit a transfer with amount "<amount>"
    Then the transfer outcome should be "<expected_outcome>"

    Examples:
      | amount    | expected_outcome |
      | 0.01      | accepted         |
      | 100000    | accepted         |
      | 0         | rejected         |
      | 100000.01 | rejected         |

  @boundary
  Scenario Outline: IBAN length boundary validation (14 to 34 alphanumeric characters)
    Given I am logged in as "Purchase Manager"
    And I navigate to the bank transfer creation form
    When I submit a transfer with an IBAN of length <length>
    Then the transfer outcome should be "<expected_outcome>"

    Examples:
      | length | expected_outcome |
      | 14     | accepted         |
      | 34     | accepted         |
      | 13     | rejected         |
      | 35     | rejected         |

  @boundary @date
  Scenario Outline: Scheduled transfer date boundary validation (tomorrow to today + 90 days)
    Given I am logged in as "Administrator"
    And I navigate to the bank transfer creation form
    When I submit a scheduled transfer for "<relative_date>"
    Then the transfer outcome should be "<expected_outcome>"

    Examples:
      | relative_date   | expected_outcome |
      | tomorrow        | accepted         |
      | today + 90 days | accepted         |
      | today           | rejected         |
      | yesterday       | rejected         |
      | today + 91 days | rejected         |
