import { useState } from "react";
import { roles, flows, example } from "./domain.ts";
import { money, type Props } from "./ui.tsx";
export default function Screen({ data: s, role, send }: Props) {
  const [item, set] = useState(example.item),
    [price, edit] = useState("120");
  const moves = Object.entries(flows).filter(([, a]) => a[1] === s.status);
  const next = moves.length ? roles[moves[0][1][0]] : null;
  return (
    <>
      <h1>{s.item || "Nova negociação"}</h1>
      <p>
        {next
          ? next === role
            ? "Continue como " + role.split(" ")[0] + "."
            : "Selecione " + next + " acima para continuar."
          : "Cenário finalizado. Reinicie para testar outro desfecho."}
      </p>
      <section>
        <article>
          <small>ETAPA ATUAL</small>
          <h2>{s.status}</h2>
          {s.item ? (
            <b className="price">{money(s.amount)}</b>
          ) : (
            <>
              <label>
                Item
                <input
                  value={item}
                  onChange={(e) => set(e.target.value)}
                  maxLength={60}
                />
              </label>
              <label>
                Valor (R$)
                <input
                  type="number"
                  min="1"
                  max="500"
                  step=".01"
                  value={price}
                  onChange={(e) => edit(e.target.value)}
                />
              </label>
            </>
          )}
          {next === role && (
            <div className="actions">
              {moves.map(([action, m], i) => (
                <button
                  className={i ? "light" : ""}
                  key={action}
                  onClick={() =>
                    send(
                      action,
                      action === "create"
                        ? { item, amount: Math.round(Number(price) * 100) }
                        : {},
                    )
                  }
                >
                  {m[3]}
                </button>
              ))}
            </div>
          )}
          <p>
            {s.status === "Em disputa"
              ? "O saldo segue bloqueado até a decisão da mediação."
              : "O valor só sai da custódia após a confirmação ou a decisão da mediação."}
          </p>
        </article>
        <article>
          <small>EM CUSTÓDIA</small>
          <b className="price">{money(s.held)}</b>
          <div className="row">
            Ana<span>{money(s.buyer)}</span>
          </div>
          <div className="row">
            Bruno<span>{money(s.seller)}</span>
          </div>
          <small>HISTÓRICO</small>
          {s.history.length ? (
            <ol>
              {s.history.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ol>
          ) : (
            <p>O convite inicia o histórico.</p>
          )}
        </article>
      </section>
    </>
  );
}
