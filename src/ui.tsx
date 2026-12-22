import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { name, roles, initial, apply } from "./domain.ts";
import Screen from "./Screen.tsx";
import "./style.css";
declare const PAGES: boolean;
export const money = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export type Props = {
  data: ReturnType<typeof initial>;
  role: string;
  send: (action: string, fields?: Record<string, unknown>) => void;
};
async function request(path: string, payload?: object) {
  const response = await fetch(
    "./api/sessions" + path,
    payload
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      : {},
  );
  const result = await response.json();
  if (!response.ok) throw new Error(result.message);
  return result;
}
type Session = { id: string; rev: number; data: Props["data"] };
const key = name + (PAGES ? "local" : "api");
function App() {
  const [row, set] = useState<Session>(),
    [role, pick] = useState(roles[0]),
    [error, warn] = useState(""),
    [busy, lock] = useState(false);
  function save(next: Session) {
    set(next);
    sessionStorage.setItem(key, JSON.stringify(next));
  }
  async function run(fn: () => Promise<Session>) {
    lock(true);
    warn("");
    try {
      save(await fn());
    } catch (e) {
      warn((e as Error).message);
    } finally {
      lock(false);
    }
  }
  function start(reset = false) {
    run(async () => {
      const cached = !reset && sessionStorage.getItem(key);
      if (cached) {
        const s = JSON.parse(cached);
        if (PAGES) return s;
        try {
          return await request("/" + s.id);
        } catch {
          /* uma sessão em memória pode ter expirado */
        }
      }
      return PAGES
        ? { id: crypto.randomUUID(), rev: 0, data: initial() }
        : request("", {});
    });
  }
  useEffect(() => start(), []);
  function send(action: string, fields = {}) {
    if (!row || busy) return;
    const cmd = { ...fields, role, action, rev: row.rev };
    run(async () =>
      PAGES
        ? { ...row, rev: row.rev + 1, data: apply(row.data, cmd) }
        : request("/" + row.id + "/actions", cmd),
    );
  }
  return (
    <main className={name}>
      <header>
        <strong>
          <i />
          {name}
        </strong>
        <small>DEMONSTRAÇÃO</small>
        <button
          className="light"
          disabled={busy}
          onClick={() => {
            pick(roles[0]);
            start(true);
          }}
        >
          Reiniciar
        </button>
      </header>
      <fieldset disabled={busy}>
        <nav aria-label="Perfil fictício">
          {roles.map((r) => (
            <button
              aria-pressed={role === r}
              key={r}
              onClick={() => {
                pick(r);
                warn("");
              }}
            >
              {r}
            </button>
          ))}
        </nav>
        {error && <p role="alert">{error}</p>}
        {row && <Screen key={row.id} data={row.data} role={role} send={send} />}
      </fieldset>
      <footer>
        Dados fictícios. Nenhuma transferência real.{" "}
        {PAGES ? (
          "Sessão local nesta aba."
        ) : (
          <a href="./docs/">Documentação da API</a>
        )}
        　
        <a
          href={"https://github.com/bloomcr4zy/" + name.toLowerCase() + "-demo"}
        >
          Código no GitHub
        </a>
      </footer>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
