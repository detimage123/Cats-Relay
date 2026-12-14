#!/bin/sh
set -eu
cd "$(dirname "$0")"
command -v node >/dev/null || { echo 'Install Node.js 20+ first.'; exit 1; }
command -v python3 >/dev/null || { echo 'Install Python 3 first.'; exit 1; }
exec node server.js

