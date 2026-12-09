# UC-XXX: [Use Case & Test Case Title]
<!-- INV-DOC-04: Calculate UC-XXX for the active project via 'ai-agents next-id usecase'. -->

> **Parent Feature**: [`FEAT-XXX`](../features/)  
> **Owner**: QA Engineer (`@qa`), Product Manager (`@product-manager`)

---

## 1. Use Case Specification (`UC-XXX`)
- **Primary Actor**: [e.g., End User, Tenant Admin, Autonomous Agent]
- **Preconditions**: [System state required before execution]
- **Main Flow**:
  1. [Actor action]
  2. [System response]
- **Alternate / Failure Flows**:
  - [Invalid input / unauthorized access / boundary condition]

---

## 2. Corresponding Test Case (`TC-XXX`)
- **Test File & Function**: `tests/test_<module>_suite.py::test_<case_name>`
- **Setup / Fixtures**: [Domain-authentic test data — zero dummy names per INV-06]
- **Assertions**:
  - Happy path: [Expected return code / state change]
  - Boundary / Negative path: [Expected explicit error / rejection]
- **Execution Status**: Pending | Passing
