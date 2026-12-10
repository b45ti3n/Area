import { config } from "dotenv";
import { expand } from "dotenv-expand";
import { defineConfig } from "drizzle-kit";

// Locally the URL comes from the root .env, with ${VAR} expanded as the server does; in
// Docker, from the container's environment. Values already in the environment win.
expand(config({ path: "../.env", quiet: true }));

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL is missing: copy .env.example to .env at the root of the repository");
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./libs/database/src/schema",
  out: "./drizzle",
  dbCredentials: { url },
});
