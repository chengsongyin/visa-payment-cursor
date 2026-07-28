variable "subscription_id" {
  type        = string
  description = "Azure subscription ID"
  default     = "36dc9c03-7731-4ed3-b14b-eba3a002a0d8"
}

variable "location" {
  type        = string
  description = "Azure region for RG / ACR (app runs in the shared CAE region)"
  default     = "eastus"
}

variable "existing_cae_name" {
  type        = string
  description = "Existing Container Apps Environment (free trial allows only 1 per subscription)"
  default     = "delivery-ai-env"
}

variable "existing_cae_resource_group" {
  type        = string
  description = "Resource group of the existing Container Apps Environment"
  default     = "delivery-ai-rg"
}

variable "project_name" {
  type        = string
  description = "Short project name used in resource naming"
  default     = "caseforge"
}

variable "environment" {
  type        = string
  description = "Environment label"
  default     = "dev"
}

variable "tags" {
  type        = map(string)
  description = "Common resource tags"
  default = {
    project     = "caseforge"
    environment = "dev"
    managed_by  = "terraform"
  }
}
