#!/bin/sh
set -eu
cd "$(dirname "$0")"
export MONGOMS_DISABLE_POSTINSTALL=1
case "$(node -p 'process.versions.node.split(".")[0]')" in
  2[6-9]|[3-9][0-9]) ;;
  *) echo 'Use Node.js 26 or newer to build the Twikoo Worker.' >&2; exit 1 ;;
esac
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
git clone --quiet --depth 1 --branch 2.0.20 https://github.com/twikoojs/twikoo.git "$temp/source"
[ "$(git -C "$temp/source" rev-parse HEAD)" = "6496088eae3c895da996a863055cc897774b3071" ]
(
  cd "$temp/source"
  npx --yes pnpm@12.5.1 install --frozen-lockfile --filter '@twikoojs/cloudflare...' --filter twikoo-monorepo
  npx --yes pnpm@12.5.1 -r --filter '@twikoojs/cloudflare...' build
)
test -f "$temp/source/packages/server-cloudflare/dist/index.js"
mkdir -p upstream
cp -R "$temp/source/packages/server-cloudflare/dist/." upstream/
