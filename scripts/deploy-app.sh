#!/usr/bin/env bash
# Phase 2: build image and point the Container App at it (managed identity pull).
# Free-trial note: ACR Tasks are often blocked — falls back to local docker build/push.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "${ROOT}/infra"

RG=$(terraform output -raw resource_group_name)
ACR_NAME=$(terraform output -raw acr_name)
ACR_SERVER=$(terraform output -raw acr_login_server)
APP_NAME=$(terraform output -raw container_app_name)
TAG="${TAG:-$(git -C "${ROOT}" rev-parse --short HEAD 2>/dev/null || echo latest)}"
IMAGE="${ACR_SERVER}/caseforge/decision-desk:${TAG}"
IMAGE_LATEST="${ACR_SERVER}/caseforge/decision-desk:latest"

echo "==> Building ${IMAGE}"
if az acr build --registry "${ACR_NAME}" --image "caseforge/decision-desk:${TAG}" --image "caseforge/decision-desk:latest" "${ROOT}"; then
  echo "Built via ACR Tasks"
else
  echo "ACR Tasks unavailable — using local Docker build + push"
  command -v docker >/dev/null || { echo "Docker is required for local build"; exit 1; }
  az acr login --name "${ACR_NAME}"
  docker build --platform linux/amd64 -t "${IMAGE}" -t "${IMAGE_LATEST}" "${ROOT}"
  docker push "${IMAGE}"
  docker push "${IMAGE_LATEST}"
fi

echo "==> Linking ACR with system-assigned managed identity"
az containerapp registry set \
  --name "${APP_NAME}" \
  --resource-group "${RG}" \
  --server "${ACR_SERVER}" \
  --identity system

echo "==> Waiting briefly for AcrPull propagation"
sleep 20

echo "==> Updating Container App image"
for i in 1 2 3 4 5 6; do
  if az containerapp update \
    --name "${APP_NAME}" \
    --resource-group "${RG}" \
    --image "${IMAGE}" \
    --set-env-vars "PORT=3000" "NODE_ENV=production"; then
    break
  fi
  echo "Retry ${i}/6 in 30s (waiting for AcrPull)..."
  sleep 30
done

az containerapp ingress update \
  --name "${APP_NAME}" \
  --resource-group "${RG}" \
  --target-port 3000 \
  --type external >/dev/null || true

URL=$(terraform output -raw app_url)
echo ""
echo "Deployed: ${URL}"
echo "Health:   ${URL}/api/health"
