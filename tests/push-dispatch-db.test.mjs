import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import test from "node:test";
import { fixture } from "../scripts/test-push-dispatch-db.mjs";

test("incremental migrations and reversals stay in separate directories", () => {
  const migrations = readdirSync("supabase/migrations");
  const rollbacks = readdirSync("supabase/rollbacks");
  assert.ok(!migrations.some(file => file.endsWith(".rollback.sql")));
  for (const file of migrations.filter(f => f.endsWith(".sql"))) {
    assert.ok(rollbacks.includes(file.replace(/\.sql$/, ".rollback.sql")), file);
  }
});

test("generated DO blocks have matching delimiters and verify the campaign PK specifically", () => {
  const f = fixture();
  for (const sql of [f.conflict(f.ids[0]), f.cleanup(0)]) {
    assert.equal(sql.split("$$").length, 3);
    assert.ok(sql.includes("end; $$;"));
    assert.doesNotMatch(sql, /end; \$;/);
  }
  assert.match(f.conflict(f.ids[0]), /get stacked diagnostics violated = constraint_name/);
  assert.match(f.conflict(f.ids[0]), /distinct from 'push_campaigns_pkey' then raise/);
  assert.ok(f.conflict(f.ids[0]).includes(f.reserve(f.app, f.ids[0], 1)));
});

test("synthetic race and cleanup bind each generated campaign to the right app and domain", () => {
  const f = fixture();
  assert.equal(new Set([...f.ids, f.otherId, f.app, f.second]).size, 23);
  assert.ok(f.tenant.endsWith(".invalid") && f.alias.endsWith(".invalid"));
  for (const [i,id] of f.ids.entries()) {
    assert.ok(f.race(i,123,false).includes(f.reserve(f.app,id,0,f.domain(i))));
    assert.doesNotMatch(f.race(i,123,true), /reserve_push_dispatch/);
    const cleanup = f.cleanup(i);
    assert.ok(cleanup.includes(f.matches(f.app,id,f.domain(i))));
    assert.ok(cleanup.includes(f.matches(f.second,f.otherId,f.tenant)));
    assert.match(cleanup, /version=1[\s\S]*open_campaign_id is null/);
    assert.match(cleanup, /raise exception 'synthetic residue'/);
  }
});
