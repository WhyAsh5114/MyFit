#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# OTA Bundle Upload Script
#
# Zips the production build and uploads it to the MyFit API's OTA endpoint, in the channel
# for the Capacitor core the build used (`pnpm ota:channel`). Set OTA_CHANNEL to override.
#
# Prerequisites:
#   1. Run `pnpm build` first to produce the `build/` directory
#   2. Set OTA_API_URL and OTA_UPLOAD_KEY environment variables
#
# Usage:
#   OTA_API_URL=https://api.myfit.fit OTA_UPLOAD_KEY=secret pnpm ota:upload
#
# CI passes --if-changed, which uploads only when the committed app differs from the channel's
# latest bundle. It needs the PUBLIC_* variables the build used, since they end up in the bundle.
# ---------------------------------------------------------------------------
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
BUILD_DIR="$PROJECT_DIR/build"
ZIP_FILE="$PROJECT_DIR/ota-bundle.zip"

# --- Validate ---------------------------------------------------------------
: "${OTA_API_URL:?OTA_API_URL must be set (e.g. https://api.myfit.fit)}"
: "${OTA_UPLOAD_KEY:?OTA_UPLOAD_KEY must be set}"

if [ ! -d "$BUILD_DIR" ]; then
  echo "ERROR: Build directory not found at $BUILD_DIR"
  echo "Run 'pnpm build' first."
  exit 1
fi

CHANNEL="${OTA_CHANNEL:-$(cd "$PROJECT_DIR" && pnpm --silent run ota:channel)}"

# --- Skip an unchanged app --------------------------------------------------
# The version ends in a fingerprint of everything that can change the bundle, so the server's
# latest version says which source it was built from. Asking the server, instead of comparing with
# the previous push, also uploads what an earlier failed or cancelled run left out.
# The list names what to leave out: a path missing from it costs a needless upload, not a lost one.
VERSION=""
if [ "${1:-}" = "--if-changed" ]; then
  cd "$PROJECT_DIR/../.."
  SOURCE_ID="$(
    {
      git ls-files --stage -- apps/frontend packages package.json pnpm-lock.yaml pnpm-workspace.yaml \
        ':!apps/frontend/tests' ':!apps/frontend/android' ':!apps/frontend/ios' \
        ':!apps/frontend/assets' ':!apps/frontend/scripts/screenshots' \
        ':!apps/frontend/playwright*.config.ts' ':!apps/frontend/capacitor.config.ts' \
        ':!apps/frontend/Dockerfile' ':!apps/frontend/nginx.conf' \
        ':!packages/shared/migrations-postgres' ':!*/AGENTS.md' ':!*/README.md'
      echo "$PUBLIC_API_URL|$PUBLIC_POSTHOG_KEY|$PUBLIC_POSTHOG_HOST"
    } | shasum -a 256 | cut -c1-12
  )"
  LATEST="$(curl -sSf "${OTA_API_URL}/api/ota/latest?channel=${CHANNEL}")"
  if [[ "$LATEST" == *"-${SOURCE_ID}\""* ]]; then
    echo "The app has not changed since the latest bundle ($SOURCE_ID). Nothing to upload."
    exit 0
  fi
  VERSION="$(date -u +%Y%m%d-%H%M%S)-${SOURCE_ID}"
fi

# --- Create zip -------------------------------------------------------------
echo "→ Zipping build directory..."
rm -f "$ZIP_FILE"
cd "$BUILD_DIR"
zip -r "$ZIP_FILE" . -x '.DS_Store' > /dev/null
cd "$PROJECT_DIR"

ZIP_SIZE=$(du -h "$ZIP_FILE" | cut -f1)
echo "  Bundle: $ZIP_SIZE"

# --- Upload -----------------------------------------------------------------
echo "→ Uploading to $OTA_API_URL/api/ota/upload ..."

echo "  Channel: $CHANNEL"

HTTP_CODE=$(curl -s -o /dev/stderr -w "%{http_code}" \
  -X POST \
  -H "Authorization: Bearer ${OTA_UPLOAD_KEY}" \
  -F "file=@${ZIP_FILE}" \
  -F "channel=${CHANNEL}" \
  -F "version=${VERSION}" \
  "${OTA_API_URL}/api/ota/upload")

# Clean up
rm -f "$ZIP_FILE"

if [ "$HTTP_CODE" -eq 201 ]; then
  echo ""
  echo "✅ OTA bundle uploaded successfully!"
else
  echo ""
  echo "❌ Upload failed with HTTP $HTTP_CODE"
  exit 1
fi
