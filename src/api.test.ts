import test from "node:test";
import assert from "node:assert/strict";
import { server } from "./server.ts";
import { example } from "./domain.ts";
test("API: sessão, isolamento, concorrência e documentação", async (t) => {
  process.env.NODE_ENV = "test";
  const api = await server(process.env.TEST_DATABASE_URL);
  t.after(() => api.close());
  const create = async () =>
    (await api.inject({ method: "POST", url: "/api/sessions" })).json();
  const a = await create(),
    b = await create();
  assert.notEqual(a.id, b.id);
  const url = "/api/sessions/" + a.id + "/actions";
  const write = () => api.inject({ method: "POST", url, payload: example });
  assert.deepEqual(
    (await Promise.all([write(), write()])).map((r) => r.statusCode).sort(),
    [200, 409],
  );
  assert.equal((await api.inject("/api/sessions/" + b.id)).json().rev, 0);
  assert.equal(
    (await api.inject({ method: "POST", url, payload: {} })).statusCode,
    400,
  );
  assert.equal(
    (
      await api.inject({
        method: "POST",
        url,
        payload: { ...example, rev: 1, role: "inexistente" },
      })
    ).statusCode,
    400,
  );
  assert.equal((await api.inject("/docs/json")).statusCode, 200);
});
