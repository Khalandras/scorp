#!/usr/bin/env bash
# Helpers partagés product.sh, platform.sh, smart.sh
set -euo pipefail

export DOCKER_BUILDKIT=1
export COMPOSE_DOCKER_CLI_BUILD=1

_deploy_env_loaded=false

deploy_root() {
  echo "$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
}

deploy_load_env() {
  if [[ "$_deploy_env_loaded" == true ]]; then
    return 0
  fi
  local root env_file
  root="$(deploy_root)"
  env_file="$root/.deploy.env"
  if [[ -f "$env_file" ]]; then
    set -a
    # shellcheck disable=SC1090
    source "$env_file"
    set +a
  fi
  _deploy_env_loaded=true
}

resolve_image_tag() {
  deploy_load_env
  if [[ -n "${KHALANDRAS_IMAGE_TAG:-}" ]]; then
    echo "$KHALANDRAS_IMAGE_TAG"
    return 0
  fi
  local root
  root="$(deploy_root)"
  if git -C "$root" rev-parse HEAD >/dev/null 2>&1; then
    echo "sha-$(git -C "$root" rev-parse --short=7 HEAD)"
  else
    echo "main"
  fi
}

deploy_prepare_pull() {
  deploy_load_env
  export KHALANDRAS_IMAGE_TAG="$(resolve_image_tag)"
}

deploy_diff_range() {
  if [[ -n "${KHALANDRAS_DEPLOY_DIFF_RANGE:-}" ]]; then
    echo "$KHALANDRAS_DEPLOY_DIFF_RANGE"
    return 0
  fi
  if git rev-parse HEAD^ >/dev/null 2>&1; then
    echo "HEAD^..HEAD"
  else
    echo "HEAD"
  fi
}

deploy_diff_files() {
  local root="${1:-$(deploy_root)}"
  git -C "$root" diff --name-only "$(deploy_diff_range)" 2>/dev/null || true
}

worker_deps_changed() {
  local files
  files="$(deploy_diff_files)"
  [[ -z "$files" ]] && return 1
  echo "$files" | grep -qE '^package-lock\.json$|^apps/web/package\.json$|^apps/web/Dockerfile$|^packages/db/'
}

worker_src_only_change() {
  local product="$1"
  local files app_pattern
  files="$(deploy_diff_files)"
  [[ -z "$files" ]] && return 0
  app_pattern="^apps/web-${product}/"
  while IFS= read -r f; do
    [[ -z "$f" ]] && continue
    if [[ "$f" =~ ^apps/web/src/ ]] || [[ "$f" =~ $app_pattern ]]; then
      continue
    fi
    return 1
  done <<<"$files"
  return 0
}

resolve_pull_mode() {
  local use_pull="${1:-false}"
  local local_build="${2:-false}"
  deploy_load_env
  if [[ "$use_pull" == true ]]; then
    echo true
    return 0
  fi
  if [[ "$local_build" == true ]]; then
    echo false
    return 0
  fi
  if [[ "${USE_GHCR:-}" == "1" || "${USE_GHCR:-}" == "true" ]]; then
    echo true
    return 0
  fi
  if [[ -n "${KHALANDRAS_IMAGE_TAG:-}" ]]; then
    echo true
    return 0
  fi
  echo false
}

compose_deploy() {
  local use_pull="$1"
  shift
  if [[ "$use_pull" == true ]]; then
    docker compose -f docker-compose.yml -f docker-compose.prod.yml "$@"
  else
    docker compose "$@"
  fi
}

image_tag_label() {
  echo "$(resolve_image_tag)"
}

# Post-deploy perf : bash scripts/perf-check.sh && bash scripts/perf-check.sh --bench-paths
