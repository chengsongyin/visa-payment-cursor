# Standardized Prompt Templates

Use these when asking Cursor (or any AI) for tests or feature code. Weak prompts like "fix this" or "write a test" are **not** allowed for production paths.

See also: Context Isolation rule in `.cursor/rules/context-isolation.mdc`.

| Need | Template |
|------|----------|
| Tests / coverage | [malicious-qa.md](./malicious-qa.md) |
| Feature / refactor / review | [architectural-compliance.md](./architectural-compliance.md) |

## How to use

1. Attach or `@`-mention the target file(s) only (Context Isolation).
2. Paste the template; fill bracketed fields.
3. Reject output that skips listed failure modes or returns placeholders.

## CI / merge enforcement

Cursor rules are **not** merge gates by themselves. See [ci-enforcement.md](./ci-enforcement.md): GitHub Actions `prompt-guardrails` + PR template attestation + branch protection.
