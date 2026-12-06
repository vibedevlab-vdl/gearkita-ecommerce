#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
GEARKITA_PHP_BIN="${GEARKITA_PHP_BIN:-/Applications/XAMPP/xamppfiles/bin/php}"
if [ ! -x "$GEARKITA_PHP_BIN" ]; then GEARKITA_PHP_BIN=php; fi
for file in index.php api/*.php app/*.php app/pages/*.php scripts/*.php database/migrate.php; do
  "$GEARKITA_PHP_BIN" -n -l "$file"
done
"$GEARKITA_PHP_BIN" -n tests/backend-test.php
