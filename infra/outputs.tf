output "resource_group_name" {
  description = "Resource group for CaseForge"
  value       = azurerm_resource_group.main.name
}

output "acr_name" {
  description = "Azure Container Registry name"
  value       = azurerm_container_registry.main.name
}

output "acr_login_server" {
  description = "ACR login server"
  value       = azurerm_container_registry.main.login_server
}

output "container_app_name" {
  description = "Decision Desk Container App name"
  value       = azurerm_container_app.decision_desk.name
}

output "container_app_environment_name" {
  description = "Shared Container Apps Environment name"
  value       = data.azurerm_container_app_environment.shared.name
}

output "app_url" {
  description = "Public HTTPS URL for Decision Desk"
  value       = "https://${azurerm_container_app.decision_desk.ingress[0].fqdn}"
}
