// Optional database security check, separate from npm test.
// LOCAL ISOLATED DATABASE ONLY: creates and drops a scratch database.
// Usage: node scripts/security-sql-check.mjs   (needs psql; see PG* env vars)
import { execFileSync } from 'node:child_process'
import process from 'node:process'

const psql = process.env.KDEC_TEST_PSQL || 'psql'
const database = 'kdec_security_check'
const files = [
  'test/sql/supabase-roles-stub.sql', 'test/sql/auth-stub.sql', 'test/sql/storage-stub.sql',
  'supabase-schema-FULL.sql', 'test/sql/security-hardening.sql', 'test/sql/function-grants.sql',
]
const run = (db, args) => execFileSync(psql, ['-X', '-q', '-v', 'ON_ERROR_STOP=1', '-d', db, ...args], { stdio: 'inherit' })

run('postgres', ['-c', `drop database if exists ${database}`, '-c', `create database ${database}`])
try {
  for (const file of files) run(database, ['-f', file])
} finally {
  if (!process.env.KDEC_KEEP_DB) run('postgres', ['-c', `drop database if exists ${database}`])
}
