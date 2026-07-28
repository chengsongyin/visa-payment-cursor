#!/usr/bin/env bash
# Bootstrap GitHub Actions OIDC federation for Terraform + AKS deploy.
# Prerequisites: az login, Owner/User Access Admin on the subscription, gh auth.
set -euo pipefail

SUBSCRIPTION_ID="${AZURE_SUBSCRIPTION_ID:-36dc9c03-7731-4ed3-b14b-eba3a002a0d8}"
TENANT_ID="${AZURE_TENANT_ID:-24810fb5-6d48-4d87-b5df-17c80805f423}"
APP_NAME="${APP_NAME:-sp-caseforge-github}"
GITHUB_ORG_REPO="${GITHUB_ORG_REPO:-chengsongyin/visa-payment-cursor}"
LOCATION="${LOCATION:-eastus}"

echo "==> Using subscription ${SUBSCRIPTION_ID}"
az account set --subscription "${SUBSCRIPTION_ID}"

echo "==> Creating (or reusing) Entra app + service principal: ${APP_NAME}"
APP_ID=$(az ad app list --display-name "${APP_NAME}" --query "[0].appId" -o tsv)
if [[ -z "${APP_ID}" || "${APP_ID}" == "null" ]]; then
  APP_ID=$(az ad app create --display-name "${APP_NAME}" --query appId -o tsv)
  az ad sp create --id "${APP_ID}" >/dev/null
fi
SP_OBJECT_ID=$(az ad sp show --id "${APP_ID}" --query id -o tsv)

echo "==> Federated credential for repo ${GITHUB_ORG_REPO} (refs/heads/main)"
CRED_NAME="github-main"
EXISTING=$(az ad app federated-credential list --id "${APP_ID}" --query "[?name=='${CRED_NAME}'].name" -o tsv || true)
if [[ -z "${EXISTING}" ]]; then
  az ad app federated-credential create --id "${APP_ID}" --parameters "{
    \"name\": \"${CRED_NAME}\",
    \"issuer\": \"https://token.actions.githubusercontent.com\",
    \"subject\": \"repo:${GITHUB_ORG_REPO}:ref:refs/heads/main\",
    \"audiences\": [\"api://AzureADTokenExchange\"]
  }" >/dev/null
fi

# Also allow pull_request and environment if needed later
for pair in "github-pr:repo:${GITHUB_ORG_REPO}:pull_request"; do
  NAME="${pair%%:*}"
  SUBJECT="${pair#*:}"
  EXISTS=$(az ad app federated-credential list --id "${APP_ID}" --query "[?name=='${NAME}'].name" -o tsv || true)
  if [[ -z "${EXISTS}" ]]; then
    az ad app federated-credential create --id "${APP_ID}" --parameters "{
      \"name\": \"${NAME}\",
      \"issuer\": \"https://token.actions.githubusercontent.com\",
      \"subject\": \"${SUBJECT}\",
      \"audiences\": [\"api://AzureADTokenExchange\"]
    }" >/dev/null || true
  fi
done

echo "==> Assigning Contributor on subscription (least-privilege can be narrowed later)"
az role assignment create \
  --assignee-object-id "${SP_OBJECT_ID}" \
  --assignee-principal-type ServicePrincipal \
  --role Contributor \
  --scope "/subscriptions/${SUBSCRIPTION_ID}" \
  >/dev/null || echo "(Contributor assignment may already exist)"

az role assignment create \
  --assignee-object-id "${SP_OBJECT_ID}" \
  --assignee-principal-type ServicePrincipal \
  --role "User Access Administrator" \
  --scope "/subscriptions/${SUBSCRIPTION_ID}" \
  >/dev/null || echo "(UAA assignment may already exist — needed for AcrPull role assigns)"

echo "==> Setting GitHub Actions secrets/vars"
if command -v gh >/dev/null 2>&1; then
  gh secret set AZURE_CLIENT_ID --body "${APP_ID}" --repo "${GITHUB_ORG_REPO}"
  gh secret set AZURE_TENANT_ID --body "${TENANT_ID}" --repo "${GITHUB_ORG_REPO}"
  gh secret set AZURE_SUBSCRIPTION_ID --body "${SUBSCRIPTION_ID}" --repo "${GITHUB_ORG_REPO}"
  gh variable set AZURE_LOCATION --body "${LOCATION}" --repo "${GITHUB_ORG_REPO}" || true
else
  echo "gh CLI not found — set these GitHub secrets manually:"
  echo "  AZURE_CLIENT_ID=${APP_ID}"
  echo "  AZURE_TENANT_ID=${TENANT_ID}"
  echo "  AZURE_SUBSCRIPTION_ID=${SUBSCRIPTION_ID}"
fi

echo ""
echo "Done. App ID: ${APP_ID}"
echo "Next: push to main or run the azure-aks workflow."
