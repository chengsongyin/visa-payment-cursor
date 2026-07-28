## Summary

<!-- What changed and why -->

## Prompt engineering attestation (required)

Before request for review / merge, complete **all** boxes. CI job `Verify prompt engineering gates` fails if any remain unchecked.

- [ ] **Context Isolation** — Only in-scope files were attached; language/runtime and failure domains (DB/queue/webhook/idempotency) were named before asking AI to generate code or tests.
- [ ] **Malicious QA** — Tests (if this PR adds/changes behavior) used `docs/prompts/malicious-qa.md` (adversarial cases: amounts, idempotency, timeouts, duplicates). Mark done even if N/A: write `N/A — no new tests` in the summary.
- [ ] **Architectural Compliance** — Feature/refactor changes were reviewed with `docs/prompts/architectural-compliance.md` (SRP, no global mutable state, failure isolation).

## Test plan

- [ ] Happy path verified
- [ ] At least one failure-mode / edge case verified (or N/A with reason)

## Links

- Templates: `docs/prompts/`
- Cursor rules: `.cursor/rules/`
