import test from "node:test";
import assert from "node:assert/strict";
import { apply, initial, roles, flows, example } from "./domain.ts";
function step(s: ReturnType<typeof initial>, action: keyof typeof flows) {
  const n = apply(s, { ...example, action, role: roles[flows[action][0]] });
  assert.equal(n.buyer + n.seller + n.held, 50000);
  return n;
}
const paid = step(step(step(initial(), "create"), "accept"), "pay");
const delivered = step(paid, "deliver");
test("confirmação libera uma única vez", () => {
  const s = step(delivered, "confirm");
  assert.equal(s.seller, 12000);
  assert.throws(() => step(s, "confirm"));
  assert.throws(() => step(paid, "pay"));
});
test("disputa bloqueia confirmação e admite dois desfechos", () => {
  const s = step(delivered, "dispute");
  assert.equal(s.held, 12000);
  assert.throws(() => step(s, "confirm"));
  assert.equal(step(s, "refund").buyer, 50000);
  assert.equal(step(s, "release").seller, 12000);
});
test("papéis e limites", () => {
  assert.throws(() => apply(initial(), { ...example, amount: -1 }));
  assert.throws(() => apply(delivered, { role: roles[1], action: "confirm" }));
  assert.throws(() => step(initial(), "pay"));
});
