#!/usr/bin/env bash
# Runs the migrations + security test suite against a throwaway local database.
# Requires a local PostgreSQL 15+ server. Usage: ./supabase/tests/run.sh
set -euo pipefail
cd "$(dirname "$0")/.."
DB="${TEST_DB:-datalystic_test}"
PSQL="${PSQL:-psql}"

$PSQL -q -d postgres -c "drop database if exists $DB" -c "create database $DB"
$PSQL -q -v ON_ERROR_STOP=1 -d "$DB" -f tests/00_supabase_shim.sql
for f in migrations/*.sql; do
  echo "applying $f"
  $PSQL -q -v ON_ERROR_STOP=1 -d "$DB" -f "$f"
done
$PSQL -v ON_ERROR_STOP=1 -d "$DB" -f tests/10_security_tests.sql | tee /tmp/datalystic-test.out
if grep -qE "\\| FAIL +\\|" /tmp/datalystic-test.out; then
  echo "Some tests FAILED"; exit 1
fi
echo "All database tests passed."
