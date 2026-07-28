# Azure Deployment Plan

> **Status:** Deployed

Generated: 2026-07-28  
Host: **Azure Container Apps** (downgraded from AKS for free-trial quotas)

---

## Summary

| Item | Value |
|------|-------|
| App URL | https://ca-decision-desk.livelyocean-11f2aca0.eastasia.azurecontainerapps.io |
| Health | https://ca-decision-desk.livelyocean-11f2aca0.eastasia.azurecontainerapps.io/api/health |
| Resource group | `rg-caseforge-dev` |
| ACR | `caseforgedev47agsd` |
| Shared CAE | `delivery-ai-env` / `delivery-ai-rg` (East Asia) |

## Why ACA + shared CAE

1. Free trial ~**4 vCPUs** → AKS Automatic not viable  
2. Free trial **max 1 CAE** → reuse existing `delivery-ai-env`  
3. ACR Tasks blocked → local `linux/amd64` Docker build/push  

## Validation Proof

| Check | Result | Timestamp |
|-------|--------|-----------|
| terraform apply | ✅ | 2026-07-28T17:14Z |
| amd64 image push | ✅ | 2026-07-28T17:25Z |
| `/api/health` | ✅ `{"status":"healthy",...}` | 2026-07-28T17:25:25Z |
| home `/` | ✅ HTTP 200 | 2026-07-28T17:25:26Z |
