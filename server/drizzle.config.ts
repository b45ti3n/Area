import { defineConfig } from "drizzle-kit";

process.loadEnvFile();

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL is missing: copy server/.env.example to server/.env");
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./libs/database/src/schema",
  out: "./drizzle",
  dbCredentials: { url },
});