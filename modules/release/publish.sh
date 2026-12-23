#!/usr/bin/env bash
set -euo pipefail

OUTPUT_DIR="${OUTPUT_DIR:-artifacts/publish}"
CONFIGURATION="${CONFIGURATION:-Release}"
DEFAULT_RUNTIME='{{Runtime}}'
RUNTIME="${RUNTIME:-$DEFAULT_RUNTIME}"
DEFAULT_API_PROJECT='{{ApiProject}}'
API_PROJECT="${API_PROJECT:-$DEFAULT_API_PROJECT}"
SKIP_FRONTEND="${SKIP_FRONTEND:-0}"
CONNECTION_ENV="${CONNECTION_ENV:-ConnectionStrings__Default}"

repo_root="${REPO_ROOT:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"
cd "$repo_root"

case "$OUTPUT_DIR" in
  /*) ;;
  *) OUTPUT_DIR="$repo_root/$OUTPUT_DIR" ;;
esac
app_dir="$OUTPUT_DIR/app"
bundle="$OUTPUT_DIR/efbundle"
case "$RUNTIME" in win-*) bundle="$bundle.exe" ;; esac

rm -rf "$app_dir"
mkdir -p "$OUTPUT_DIR"

publish_args=(-c "$CONFIGURATION" -r "$RUNTIME" --self-contained false -o "$app_dir")
if [ "$SKIP_FRONTEND" = "1" ]; then
  publish_args+=(-p:SkipFrontendBuild=true)
fi

echo "Publishing $API_PROJECT ($CONFIGURATION, $RUNTIME) to $app_dir"
dotnet publish "$API_PROJECT" "${publish_args[@]}"

dotnet tool restore

previous="${!CONNECTION_ENV:-}"
if [ -z "$previous" ]; then
  export "$CONNECTION_ENV=Host=localhost;Database=design_time_placeholder"
fi
echo "Building migration bundle $bundle"
dotnet ef migrations bundle --project "$API_PROJECT" --configuration "$CONFIGURATION" --runtime "$RUNTIME" --self-contained -o "$bundle" --force
if [ -z "$previous" ]; then
  unset "$CONNECTION_ENV"
fi

dll="$app_dir/$(basename "$API_PROJECT").dll"
echo
echo "App folder:       $app_dir"
echo "Migration bundle: $bundle"
echo "Version: check GET /api/version after starting the app"
