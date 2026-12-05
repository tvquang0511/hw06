---
name: api-test-generator
description: Generates audited API test cases (domain partitions, state transitions, security, schema) for one endpoint of the EShop SUT from api_specification.md and the SRS (README.md). Use when asked to create or extend API test cases for an endpoint, or to produce a Postman collection skeleton.
---

# API Test Generator (EShop)

Design and pseudocode: see `pseudocode.md`. The architecture diagram (`architecture_diagram.png`) is drawn by the student.

## Inputs
- `eshop-sut/api_specification.md` (endpoints, bodies)
- `eshop-sut/README.md` (FR-xx rules, SEC-01..07, state machine FR-10)
- Target endpoint, e.g. `POST /api/checkout`

## Procedure (never one generic prompt)
1. **Extract**: run `node agent-skill/extract_endpoint.js "<METHOD> <path>"` to get the endpoint's parameters, auth requirement and matching FR/SEC rules as JSON.
2. **Generate in 4 separate passes**, each saved to its own section of `test-cases/<api>_ai_raw.md`:
   - Domain partitions (ECP + BVA for every parameter)
   - State transitions (only if the SRS defines a state machine / lockout / cart lifecycle for the endpoint)
   - Security (map each applicable SEC-xx; include IDOR, role escalation, injection, token tampering)
   - Schema validation (success + each error status)
3. **Self-check** each case: has ID, precondition, concrete input, a single deterministic expected status/assertion, and a spec reference. Drop duplicates; mark vague expectations as INCOMPLETE.
4. **Do not execute or label as final.** Output is raw AI material: the human must audit (VALID/INVALID/INCOMPLETE), extend with >=5 own cases, and run in Newman.
5. **Log** prompt, model, timestamp, output into `docs/ai_audit_report.md`.

## Output format
Markdown tables: `TC ID | Category | Title | Input | Expected`.
