const assert = require("node:assert/strict");
const http = require("node:http");
const test = require("node:test");
const express = require("express");

const tasks = [];
let nextId = 1;
let lastWhere;

const prisma = {
  task: {
    create: async ({ data }) => {
      const now = new Date();
      const task = {
        id: String(nextId++),
        createdAt: now,
        updatedAt: now,
        ...data,
      };
      tasks.push(task);
      return task;
    },
    findMany: async ({ where }) => {
      lastWhere = where;
      if (!where) return [...tasks].reverse();

      const needle = where.title.contains.toLocaleLowerCase();
      return tasks
        .filter((task) => task.title.toLocaleLowerCase().includes(needle))
        .reverse();
    },
    findUnique: async ({ where }) =>
      tasks.find((task) => task.id === where.id) ?? null,
    update: async ({ where, data }) => {
      const task = tasks.find((item) => item.id === where.id);
      Object.assign(task, data, { updatedAt: new Date() });
      return task;
    },
    delete: async ({ where }) => {
      const index = tasks.findIndex((task) => task.id === where.id);
      return tasks.splice(index, 1)[0];
    },
  },
};

const prismaPath = require.resolve("../dist/prisma");
require.cache[prismaPath] = {
  id: prismaPath,
  filename: prismaPath,
  loaded: true,
  exports: { prisma },
};

const router = require("../dist/routes/task.routes").default;
const app = express();
app.use(express.json());
app.use("/api/tasks", router);

test("Task CRUD validates fields and searches titles case-insensitively", async (t) => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}/api/tasks`;
  const request = (path = "", options) => fetch(`${baseUrl}${path}`, options);
  const json = (method, body) => ({
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const invalid = await request("", json("POST", { title: "   " }));
  assert.equal(invalid.status, 400);

  const created = await request(
    "",
    json("POST", { title: "  Learn Lab 2.1  ", description: "Prisma" }),
  );
  assert.equal(created.status, 201);
  const first = (await created.json()).data;
  assert.equal(first.title, "Learn Lab 2.1");

  const secondResponse = await request(
    "",
    json("POST", { title: "Docker Agent" }),
  );
  assert.equal(secondResponse.status, 201);

  const filtered = await request("?q=%20lAb%202.1%20");
  assert.equal(filtered.status, 200);
  assert.deepEqual(
    (await filtered.json()).data.map((task) => task.id),
    [first.id],
  );
  assert.deepEqual(lastWhere, {
    title: { contains: "lAb 2.1", mode: "insensitive" },
  });

  const whitespaceQuery = await request("?q=%20%20");
  assert.equal(whitespaceQuery.status, 200);
  assert.equal(lastWhere, undefined);
  assert.equal((await whitespaceQuery.json()).data.length, 2);

  const updated = await request(
    `/${first.id}`,
    json("PATCH", { description: null }),
  );
  assert.equal(updated.status, 200);
  assert.equal((await updated.json()).data.description, null);

  const emptyPatch = await request(`/${first.id}`, json("PATCH", {}));
  assert.equal(emptyPatch.status, 400);

  const deleted = await request(`/${first.id}`, { method: "DELETE" });
  assert.equal(deleted.status, 204);

  const missing = await request(`/${first.id}`);
  assert.equal(missing.status, 404);
});
