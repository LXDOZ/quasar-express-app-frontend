import { Router } from "express";
import { prisma } from "../prisma";

type TaskFields = {
  title?: string;
  description?: string | null;
};

function readTaskFields(body: unknown): TaskFields | null {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return null;
  }

  const input = body as Record<string, unknown>;
  const fields: TaskFields = {};

  if (Object.hasOwn(input, "title")) {
    if (typeof input.title !== "string" || !input.title.trim()) {
      return null;
    }

    fields.title = input.title.trim();
  }

  if (Object.hasOwn(input, "description")) {
    if (input.description !== null && typeof input.description !== "string") {
      return null;
    }

    fields.description = input.description;
  }

  return fields;
}

const router = Router();

router.post("/", async (req, res) => {
  const fields = readTaskFields(req.body);
  if (!fields?.title) {
    res.status(400).json({ error: "ระบุ title และตรวจรูปแบบ description" });
    return;
  }

  const task = await prisma.task.create({
    data: { title: fields.title, description: fields.description },
  });
  res.status(201).json({ data: task });
});

router.get("/", async (req, res) => {
  const query = req.query.q;
  if (query !== undefined && typeof query !== "string") {
    res.status(400).json({ error: "q ต้องเป็นข้อความ" });
    return;
  }

  const search = query?.trim();
  const tasks = await prisma.task.findMany({
    where: search
      ? { title: { contains: search, mode: "insensitive" } }
      : undefined,
    orderBy: { createdAt: "desc" },
  });
  res.json({ data: tasks });
});

router.get("/:id", async (req, res) => {
  const task = await prisma.task.findUnique({ where: { id: req.params.id } });
  if (!task) {
    res.status(404).json({ error: "ไม่พบงาน" });
    return;
  }

  res.json({ data: task });
});

router.patch("/:id", async (req, res) => {
  const fields = readTaskFields(req.body);
  if (
    !fields ||
    (fields.title === undefined && fields.description === undefined)
  ) {
    res.status(400).json({ error: "ส่ง title หรือ description ที่ต้องการแก้ไข" });
    return;
  }

  const task = await prisma.task.update({
    where: { id: req.params.id },
    data: fields,
  });
  res.json({ data: task });
});

router.delete("/:id", async (req, res) => {
  await prisma.task.delete({ where: { id: req.params.id } });
  res.status(204).end();
});

export default router;
