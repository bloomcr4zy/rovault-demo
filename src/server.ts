import Fastify from "fastify";
import swagger from "@fastify/swagger";
import docs from "@fastify/swagger-ui";
import files from "@fastify/static";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import {
  initial,
  apply,
  name,
  actions,
  roles,
  fields,
  example,
} from "./domain.ts";
export async function server(connection?: string) {
  const db = connection
    ? new pg.Pool({ connectionString: connection })
    : new PGlite();
  async function sql(s: string, params: unknown[] = []) {
    if (db instanceof PGlite) return (await db.query<any>(s, params)).rows;
    return (await db.query(s, params)).rows;
  }
  const api = Fastify({ bodyLimit: 4096 });
  api.addHook("onClose", async () => {
    if (db instanceof PGlite) await db.close();
    else await db.end();
  });
  await api.register(swagger, {
    openapi: {
      info: {
        title: name + " | API de demonstração",
        version: "1.0.0",
        description:
          "Crie uma sessão, copie o id e use a revisão atual em cada ação. A escolha de perfil é fictícia. Não envie dados pessoais.",
      },
    },
  });
  await api.register(docs, { routePrefix: "/docs" });
  const params = {
    type: "object",
    properties: { id: { type: "string", format: "uuid" } },
    required: ["id"],
  };
  const state = {
    type: "object",
    properties: {
      id: { type: "string" },
      rev: { type: "integer" },
      data: { type: "object", additionalProperties: true },
    },
  };
  const error = { type: "object", properties: { message: { type: "string" } } };
  const table = "vault_sessions";
  await sql(
    "CREATE TABLE IF NOT EXISTS " +
      table +
      " (id uuid PRIMARY KEY, rev integer NOT NULL, data jsonb NOT NULL)",
  );
  api.post(
    "/api/sessions",
    { schema: { summary: "Criar cenário de teste", response: { 201: state } } },
    async (_, reply) => {
      const [row] = await sql(
        "INSERT INTO " + table + " VALUES ($1,0,$2) RETURNING *",
        [crypto.randomUUID(), JSON.stringify(initial())],
      );
      return reply.code(201).send(row);
    },
  );
  async function read(id: string) {
    return (await sql("SELECT * FROM " + table + " WHERE id=$1", [id]))[0];
  }
  api.get<{ Params: { id: string } }>(
    "/api/sessions/:id",
    {
      schema: {
        params,
        summary: "Consultar o cenário",
        response: { 200: state, 404: error },
      },
    },
    async (req, res) =>
      (await read(req.params.id)) ??
      res.code(404).send({ message: "Sessão inexistente" }),
  );
  api.post<{
    Params: { id: string };
    Body: Parameters<typeof apply>[1] & { rev: number };
  }>(
    "/api/sessions/:id/actions",
    {
      schema: {
        params,
        summary: "Executar ação com controle de versão",
        body: {
          type: "object",
          required: ["rev", "role", "action"],
          properties: {
            rev: { type: "integer", minimum: 0 },
            role: { type: "string", enum: roles },
            action: { type: "string", enum: actions },
            ...fields,
          },
          examples: [example],
        },
        response: {
          200: state,
          400: error,
          404: error,
          409: error,
          422: error,
        },
      },
    },
    async (req, res) => {
      const { id } = req.params;
      const row = await read(id);
      if (!row) return res.code(404).send({ message: "Sessão inexistente" });
      const conflict = () =>
        res
          .code(409)
          .send({
            message: "O cenário mudou. Atualize a página antes de continuar.",
          });
      if (row.rev !== req.body.rev) return conflict();
      let data;
      try {
        data = apply(row.data, req.body);
      } catch (e) {
        return res.code(422).send({ message: (e as Error).message });
      }
      const [updated] = await sql(
        "UPDATE " +
          table +
          " SET data=$1,rev=rev+1 WHERE id=$2 AND rev=$3 RETURNING *",
        [JSON.stringify(data), id, row.rev],
      );
      return updated ?? conflict();
    },
  );
  if (process.env.NODE_ENV !== "test")
    await api.register(files, { root: resolve("dist") });
  return api;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const api = await server(process.env.DATABASE_URL);
  await api.listen({
    port: Number(process.env.PORT || 3000),
    host: process.env.HOST || "127.0.0.1",
  });
}
