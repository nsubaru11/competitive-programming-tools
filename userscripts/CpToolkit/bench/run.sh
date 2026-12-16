#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
exec bun harness/run.mjs "$@"
