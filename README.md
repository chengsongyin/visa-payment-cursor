# CaseForge · Visa Decision Desk

Interactive prototype for **scalable case management and intelligent decisioning** across Visa payment workflows.

## What it demonstrates

- **Case queue** for disputes, fraud alerts, auth exceptions, and merchant risk
- **Generative AI decisioning** with confidence, rationale, risk factors, and lookalike precedents
- **Analyst workflow** — accept AI recommendation, override, or escalate (writes to audit timeline)
- **API / platform narrative** — VCR, fraud rail, and acquirer risk feed ingestion

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Stack

Next.js App Router · React 19 · Tailwind CSS 4 · TypeScript

## Engineering: AI prompt guardrails

Team prompts live under `docs/prompts/` (Malicious QA + Architectural Compliance). Cursor applies Context Isolation via `.cursor/rules/`.

**Merge gate:** `.github/workflows/prompt-guardrails.yml` verifies templates exist and that the PR checklist is checked. Details: `docs/prompts/ci-enforcement.md`.

## Azure (Container Apps)

**Live app:** https://ca-decision-desk.livelyocean-11f2aca0.eastasia.azurecontainerapps.io

Infra: `infra/` (Terraform). CI: `.github/workflows/azure-aca.yml`.

Free-trial constraints handled in this setup:

- **No AKS** — regional vCPU quota (~4) is too low
- **Reuse shared CAE** `delivery-ai-env` — trial allows only **1** Container Apps Environment per subscription
- **Local Docker build** — ACR Tasks are blocked on trial; script falls back to `docker build --platform linux/amd64` + push

### Provision + deploy

```bash
cd infra
cp terraform.tfvars.example terraform.tfvars
terraform init && terraform apply
cd ..
./scripts/deploy-app.sh
```

### Tear down (CaseForge only)

```bash
cd infra && terraform destroy
```

Does **not** delete the shared `delivery-ai-env`.
