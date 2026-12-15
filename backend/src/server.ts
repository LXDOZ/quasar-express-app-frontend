import express, { type ErrorRequestHandler } from "express";
import { Prisma } from "@prisma/client";
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import taskRoutes from "./routes/task.routes";

const app = express();
const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? "127.0.0.1";
const logsDir = path.join(__dirname, "..", "logs");
const accessLog = path.join(logsDir, "access.log");

app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/demo", async (_req, res) => {
  await appendFile(accessLog, new Date().toISOString() + " GET /api/demo\n");
  res.json({
    git: {
      title: "Advanced Git Workflow",
      detail: "ใช้ feature branch และตรวจการเปลี่ยนแปลงผ่าน Pull Request",
      fullName: "เมธี ไชยมงคล",
    },
    docker: {
      title: "Advanced Docker",
      detail: "ใช้ healthcheck, network และ volume เพื่อรันหลายบริการด้วย Compose",
      studentId: "6704101365",
    },
  });
});

app.use("/api/tasks", taskRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: "ไม่พบเส้นทาง" });
});

const handleError: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  if (typeof error === "object" && error !== null && "type" in error) {
    const type = error.type;
    if (type === "entity.parse.failed") {
      res.status(400).json({ error: "JSON ไม่ถูกต้อง" });
      return;
    }

    if (type === "entity.too.large") {
      res.status(413).json({ error: "ข้อมูลมีขนาดใหญ่เกินกำหนด" });
      return;
    }
  }

  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2025"
  ) {
    res.status(404).json({ error: "ไม่พบงาน" });
    return;
  }

  console.error(error);
  res.status(500).json({ error: "Internal server error" });
};

app.use(handleError);

async function start() {
  await mkdir(logsDir, { recursive: true });
  await new Promise<void>((resolve, reject) => {
    const server = app.listen(port, host, () => {
      console.log(`Express API listening on http://${host}:${port}`);
      resolve();
    });
    server.once("error", reject);
  });
}

start().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
