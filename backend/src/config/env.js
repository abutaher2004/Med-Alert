// =====================================================================
// config/env.js  -  reads the .env file once, so the rest of the code
// imports plain values instead of touching process.env everywhere.
// =====================================================================
import "dotenv/config";

export const env = {
  port: Number(process.env.PORT) || 5000,

  // Database (PostgreSQL defaults: postgres user, port 5432)
  db: {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD || "",
    name: process.env.DB_NAME || "medalert",
  },

  // Login tokens
  jwtSecret: process.env.JWT_SECRET || "dev-only-secret-change-me",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "8h",

  // Which website addresses may call this API (CORS)
  clientOrigins: (process.env.CLIENT_ORIGIN || "http://localhost:5173")
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean),
};

if (!process.env.JWT_SECRET) {
  console.warn("[warn] JWT_SECRET is not set in .env - using an insecure dev default.");
}