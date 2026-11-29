# Spec Delta

## ADDED Requirements

### Requirement: Checkbox has a label and a full-size target

Checkbox SHALL be a native checkbox with a visible label that may contain links, a target at least 44 px high, and a visible focus ring. Pressing a link in the label SHALL NOT change the checkbox.

#### Scenario: Toggle

- **WHEN** the user presses the label, or presses Space with the checkbox focused
- **THEN** the checkbox toggles and reports its new value

#### Scenario: Link in the label

- **WHEN** the user presses a link inside the label
- **THEN** the checkbox keeps its value
