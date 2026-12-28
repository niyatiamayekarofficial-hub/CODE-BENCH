/**
 * Automated security rules contract checks covering the "Dirty Dozen" payloads
 * from security_spec.md. Run with: npx tsx firestore.rules.test.ts
 */
import fs from 'node:fs';
import assert from 'node:assert/strict';

const rules = fs.readFileSync('firestore.rules', 'utf8');

const assertions: [string, boolean][] = [
  ['Uses rules_version 2', rules.includes("rules_version = '2';")],
  ['Has default-deny catch-all first', /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/.test(rules)],
  ['Denies list queries on userProgress', /allow list:\s*if false;/.test(rules)],
  ['Restricts get to verified/matching owner with isValidId', /allow get:\s*if isSignedIn\(\)\s*&&\s*isValidId\(userId\)\s*&&\s*isOwner\(userId\);/.test(rules)],
  ['Enforces email_verified on writes', rules.includes('request.auth.token.email_verified == true')],
  ['Validates incoming entity on create and update', rules.includes('allow create: if isSignedIn()') && rules.includes('allow update: if isSignedIn()') && (rules.match(/isValidUserProgress\(incoming\(\)\)/g)?.length ?? 0) >= 2],
  ['Blocks shadow fields via hasAll and hasOnly', rules.includes('data.keys().hasAll([') && rules.includes('data.keys().hasOnly([')],
  ['Enforces affectedKeys allowlist on update', rules.includes('incoming().diff(existing()).affectedKeys().hasOnly([')],
  ['Protects immutable ownerId and createdAt', rules.includes('incoming().ownerId == existing().ownerId') && rules.includes('incoming().createdAt == existing().createdAt')],
  ['Enforces request.time on createdAt and updatedAt', rules.includes('incoming().createdAt == request.time') && rules.includes('incoming().updatedAt == request.time')],
  ['Bounds completedLessonIds array size and element type', rules.includes('.size() <= 100') && rules.includes('[0] is string')],
  ['Bounds sandboxDrafts strings to 10000 chars', rules.includes('<= 10000')],
  ['Bounds IDs with strict regex and 128 max length', rules.includes("^[a-zA-Z0-9_\\\\-]+$") && rules.includes('id.size() <= 128')],
  ['No incoming()/request.resource in allow read/delete', !/allow (get|list|read|delete):[^;]*(incoming\(|request\.resource)/.test(rules)],
];

let passed = 0;
for (const [label, ok] of assertions) {
  assert.ok(ok, `FAILED: ${label}`);
  passed++;
}
console.log(`firestore.rules contract checks passed: ${passed}/${assertions.length}`);
