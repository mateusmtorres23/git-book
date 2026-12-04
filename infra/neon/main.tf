terraform {
  required_version = ">= 1.5.0"

  required_providers {
    neon = {
      source  = "neondatabase/neon"
      version = "0.19.0-beta.4"
    }
  }
}

provider "neon" {}

resource "neon_project" "gitbook" {
  org_id = "org-holy-lab-75027056"

  lifecycle {
    prevent_destroy = true
  }
}

import {
  to = neon_project.gitbook
  id = "bold-mountain-91714889"
}
