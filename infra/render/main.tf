terraform {
  required_version = ">= 1.5.0"

  required_providers {
    render = {
      source  = "render-oss/render"
      version = "1.9.1"
    }
  }
}

provider "render" {}

variable "branch" {
  type        = string
  description = "Branch publicada no GitHub que contém o backend de deploy."
}

variable "api_env_group_id" {
  type        = string
  description = "ID do grupo de ambiente que contém a configuração da API."
}

resource "render_web_service" "api" {
  name              = "gitbook-api"
  plan              = "free"
  region            = "ohio"
  health_check_path = "/api/auth/csrf"

  runtime_source = {
    docker = {
      repo_url        = "https://github.com/mateusmtorres23/Git-Book"
      branch          = var.branch
      context         = "backend"
      dockerfile_path = "backend/Dockerfile"
      auto_deploy     = false
    }
  }
}

resource "render_env_group_link" "api" {
  env_group_id = var.api_env_group_id
  service_ids  = [render_web_service.api.id]
}

output "api_url" {
  description = "URL pública da API."
  value       = render_web_service.api.url
}
