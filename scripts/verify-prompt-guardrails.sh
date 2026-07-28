#!/usr/bin/env bash
# Verify prompt-engineering artifacts exist and (on PRs) that the PR body attests to them.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

fail() { echo "::error::$1"; echo "FAIL: $1"; exit 1; }
ok() { echo "OK: $1"; }

echo "==> Checking Context Isolation / prompt template artifacts"

REQUIRED_FILES=(
  ".cursor/rules/context-isolation.mdc"
  ".cursor/rules/malicious-qa-tests.mdc"
  ".cursor/rules/architectural-compliance.mdc"
  "docs/prompts/README.md"
  "docs/prompts/malicious-qa.md"
  "docs/prompts/architectural-compliance.md"
)

for f in "${REQUIRED_FILES[@]}"; do
  [[ -f "$f" ]] || fail "Missing required guardrail file: $f"
  ok "found $f"
done

# Lightweight architectural smoke checks on src (failure isolation / empty catch)
if [[ -d src ]]; then
  if rg -n --glob '*.{ts,tsx,js,jsx}' 'catch\s*\([^)]*\)\s*\{\s*\}' src; then
    fail "Empty catch blocks found under src/ (violates Failure Isolation)"
  fi
  ok "no empty catch blocks under src/"
fi

# PR attestation: body must contain checked boxes for both paradigms
if [[ "${GITHUB_EVENT_NAME:-}" == "pull_request" ]]; then
  BODY_FILE="${PR_BODY_FILE:-}"
  if [[ -z "$BODY_FILE" || ! -f "$BODY_FILE" ]]; then
    fail "PR_BODY_FILE not provided for pull_request attestation"
  fi
  BODY="$(cat "$BODY_FILE")"

  # Require checked markdown task items (allow flexible wording after the box)
  echo "$BODY" | rg -qi '\[[xX]\][^\n]*(Context Isolation|context isolation)' \
    || fail "PR body must check: Context Isolation (see .github/PULL_REQUEST_TEMPLATE.md)"
  echo "$BODY" | rg -qi '\[[xX]\][^\n]*(Malicious QA|malicious qa)' \
    || fail "PR body must check: Malicious QA (or mark N/A with the Malicious QA box still checked and N/A noted)"
  echo "$BODY" | rg -qi '\[[xX]\][^\n]*(Architectural Compliance|architectural compliance)' \
    || fail "PR body must check: Architectural Compliance"

  # Reject unchecked required lines still present as [ ]
  if echo "$BODY" | rg -qi '\[[ ]\][^\n]*(Context Isolation|Malicious QA|Architectural Compliance)'; then
    fail "One or more required prompt-guardrail checkboxes are still unchecked"
  fi

  ok "PR body attests to Context Isolation + Malicious QA + Architectural Compliance"
fi

echo "All prompt-guardrail checks passed."
