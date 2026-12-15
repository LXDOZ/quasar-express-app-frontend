# My Quasar + Express App

โปรเจกต์ Lab 1.1–2.1 ประกอบด้วย Quasar SPA, Express 5 API, TypeScript, Prisma และ Supabase PostgreSQL

## ตั้งค่าฐานข้อมูลสำหรับ Lab 2.1

1. ใน Supabase โปรเจกต์ฝึก เปิด SQL Editor แล้วรัน `CREATE SCHEMA IF NOT EXISTS lab21;`
2. คัดลอก `backend/.env.example` เป็น `backend/.env` และแทน `YOUR_PASSWORD` กับ `YOUR_PROJECT_REF` ด้วยค่า connection ของโปรเจกต์ฝึก ห้าม commit ไฟล์ `.env`
3. เปิด Docker Desktop แล้วเตรียม shadow database สำหรับ Prisma Migrate:

   ```powershell
   docker run -d --rm --name lab21-shadow `
     -e POSTGRES_PASSWORD=lab21_local `
     -e POSTGRES_DB=lab21_shadow `
     -p 127.0.0.1:5433:5432 postgres:17
   docker exec lab21-shadow pg_isready -h 127.0.0.1 -U postgres -d lab21_shadow
   docker exec lab21-shadow psql -U postgres -d lab21_shadow -c "CREATE SCHEMA IF NOT EXISTS lab21;"
   ```

4. จากโฟลเดอร์ `backend` สร้าง Prisma Client และ deploy migration:

   ```powershell
   npm ci
   npm run prisma:generate
   npx prisma migrate dev --name create_tasks
   npm run build
   ```

## Development ในเครื่อง

คัดลอก `backend/.env.example` เป็น `backend/.env` ก่อนเริ่ม backend. จากรากโปรเจกต์:

```powershell
npm --prefix backend run dev
```

เปิดอีก terminal แล้วเริ่ม frontend; dev server จะ proxy `/api` ไป Express ที่ `127.0.0.1:3000`.

```powershell
npm --prefix frontend run dev
```

ทดสอบ API:

```powershell
curl.exe http://127.0.0.1:3000/api/health
curl.exe http://127.0.0.1:3000/api/demo
curl.exe "http://127.0.0.1:3000/api/tasks?q=lab"
```

CRUD มี `POST`, `GET`, `GET /:id`, `PATCH /:id` และ `DELETE /:id` ที่ `/api/tasks`. `q` ค้นหาใน title แบบไม่แยกตัวพิมพ์เล็ก/ใหญ่ และค่าว่างจะแสดงทุกรายการ.

เมื่อเสร็จแล้วหยุด server และ shadow database ด้วย `Ctrl+C` และ `docker stop lab21-shadow`.

## Docker Compose (Lab 2.2)

Compose ใช้ `backend/.env` สำหรับการเชื่อม Supabase. เริ่มทั้ง frontend และ backend ด้วย:

```powershell
docker compose config
docker compose up -d --build
docker compose ps
curl.exe http://localhost:8080/api/health
curl.exe http://localhost:8080/api/demo
curl.exe "http://localhost:8080/api/tasks?q=lab"
docker compose down
```

เปิดหน้าเว็บที่ http://localhost:8080/. Nginx ส่ง `/api/` ไปยัง Express บน Docker network; ให้ browser เรียก API ผ่าน origin เดียวกัน อย่าตั้ง `VITE_API_URL` เป็นชื่อ service `backend` เพราะชื่อดังกล่าวใช้ได้เฉพาะภายใน Docker network. Named volume `backend-logs` เก็บ access log หลัง `docker compose down` (อย่าใช้ `docker compose down -v` หากต้องการเก็บ log ไว้).
