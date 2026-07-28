# ACA Consumption — reuses the subscription's single free-trial Container Apps Environment.
# Free trial limit: MaxNumberOfGlobalEnvironmentsInSubExceeded (1 CAE per sub).

data "azurerm_container_app_environment" "shared" {
  name                = var.existing_cae_name
  resource_group_name = var.existing_cae_resource_group
}

resource "random_string" "suffix" {
  length  = 6
  upper   = false
  special = false
}

locals {
  name_prefix = "${var.project_name}-${var.environment}"
  acr_name    = substr(replace("${var.project_name}${var.environment}${random_string.suffix.result}", "-", ""), 0, 50)
}

resource "azurerm_resource_group" "main" {
  name     = "rg-${local.name_prefix}"
  location = var.location
  tags     = var.tags
}

# No admin user / no anonymous pull — AcrPull via managed identity (Phase 2)
resource "azurerm_container_registry" "main" {
  name                = local.acr_name
  resource_group_name = azurerm_resource_group.main.name
  location            = azurerm_resource_group.main.location
  sku                 = "Basic"
  admin_enabled       = false
  tags                = var.tags
}

# Phase 1: public placeholder image, no registry block.
# Phase 2 (scripts/CI): az acr build → registry set --identity system → update image.
resource "azurerm_container_app" "decision_desk" {
  name                         = "ca-decision-desk"
  container_app_environment_id = data.azurerm_container_app_environment.shared.id
  resource_group_name          = azurerm_resource_group.main.name
  revision_mode                = "Single"

  identity {
    type = "SystemAssigned"
  }

  tags = merge(var.tags, {
    "azd-service-name" = "decision-desk"
  })

  template {
    min_replicas = 0
    max_replicas = 3

    container {
      name   = "decision-desk"
      image  = "mcr.microsoft.com/azuredocs/containerapps-helloworld:latest"
      cpu    = 0.5
      memory = "1Gi"

      env {
        name  = "NODE_ENV"
        value = "production"
      }

      env {
        name  = "PORT"
        value = "3000"
      }
    }
  }

  ingress {
    external_enabled = true
    # Port 80 matches the Phase-1 placeholder image; Phase 2 sets 3000 for Next.js.
    target_port = 80
    transport   = "auto"

    traffic_weight {
      latest_revision = true
      percentage      = 100
    }
  }

  lifecycle {
    ignore_changes = [
      template[0].container[0].image,
      registry,
      ingress[0].target_port,
    ]
  }
}

resource "azurerm_role_assignment" "acr_pull" {
  scope                = azurerm_container_registry.main.id
  role_definition_name = "AcrPull"
  principal_id         = azurerm_container_app.decision_desk.identity[0].principal_id
  principal_type       = "ServicePrincipal"
}
