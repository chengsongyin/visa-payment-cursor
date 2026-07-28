# Enforcing prompt engineering in CI

## What Cursor rules do vs do not do

| Layer | Enforces? | When |
|-------|-----------|------|
| `.cursor/rules/*.mdc` | **Guidance only** (in the IDE) | While someone uses Cursor |
| `docs/prompts/*.md` | **Templates only** | When humans paste them |
| GitHub Actions `prompt-guardrails.yml` | **Hard gate** | On every PR to `main` |
| Branch protection | **Merge blocked** until the check is green | After enabling required checks |

AI cannot prove a human “thought like Malicious QA.” CI therefore enforces **artifacts + attestation + static proxies**:

1. Required rule/template files still exist (no silent deletion).
2. PR body must check Context Isolation, Malicious QA, and Architectural Compliance.
3. Empty `catch {}` under `src/` fails the build (Failure Isolation smoke check).

## Required branch protection

Repo admins: make `Verify prompt engineering gates` a **required status check** so PRs cannot merge red.

```bash
gh api repos/chengsongyin/visa-payment-cursor/branches/main/protection \
  --method PUT \
  --input - <<'EOF'
{
  "required_status_checks": {
    "strict": true,
    "contexts": ["Verify prompt engineering gates"]
  },
  "enforce_admins": true,
  "required_pull_request_reviews": {
    "required_approving_review_count": 1
  },
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false
}
EOF
```

Or in GitHub UI: **Settings → Branches → Branch protection rules → main** → require status check **Verify prompt engineering gates**.

## Future hardening (optional)

- Coverage threshold job once a real test runner lands
- CODEOWNERS for `src/` + `docs/prompts/`
- Danger.js / custom bot that comments when PR diffs touch `src/` without a `*.test.*` change
