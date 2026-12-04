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
  description = "Branch publicada no GitHub usada nos builds da API e do frontend."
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
      repo_url        = "https://github.com/mateusmtorres23/git-book"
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

moved {
  from = render_static_site.frontend
  to   = render_static_site.frontend["gitbook-frontend"]
}

resource "render_static_site" "frontend" {
  for_each = toset(["gitbook", "gitbook-frontend"])

  name           = each.key
  repo_url       = "https://github.com/mateusmtorres23/git-book"
  branch         = var.branch
  root_directory = "frontend"
  build_command  = "npm ci --include=dev && npm run build"
  publish_path   = "dist"
  auto_deploy    = false

  env_vars = {
    SKIP_INSTALL_DEPS = { value = "true" }
  }

  routes = [
    {
      source      = "/api/*"
      destination = "${trimsuffix(render_web_service.api.url, "/")}/api/*"
      type        = "rewrite"
    },
    {
      source      = "/*"
      destination = "/index.html"
      type        = "rewrite"
    },
  ]
}

output "api_url" {
  description = "URL pública da API."
  value       = render_web_service.api.url
}

output "frontend_url" {
  description = "URL pública do frontend."
  value       = render_static_site.frontend["gitbook-frontend"].url
}
