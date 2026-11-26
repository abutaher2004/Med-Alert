// =====================================================================
// server.js  -  START HERE.  Run with:  npm start   (or npm run dev)
// Checks the database, makes sure an admin account exists, then listens.
// =====================================================================
import bcrypt from "bcryptjs";
import app from "./src/app.js";
import { env } from "./src/config/env.js";
import { checkDatabase } from "./src/config/db.js";
import { userModel } from "./src/models/userModel.js";

async function start() {
  // 1. Is PostgreSQL running and is the "medalert" database imported?
  try {
    await checkDatabase();
    console.log(`[db] connected to "${env.db.name}" at ${env.db.host}:${env.db.port}`);
  } catch (err) {
    console.error("\n[db] Could not connect to PostgreSQL:", err.code || err.message);
    console.error("     1) Make sure the PostgreSQL service is running");
    console.error("     2) Create the \"medalert\" database and run database/medalert_all.sql (psql or pgAdmin)");
    console.error("     3) Check DB_* values in backend/.env\n");
    process.exit(1);
  }

  // 2. Safety net: if the users table is empty, create the demo admin
  //    (normally 04_seed.sql already did this).
  if ((await userModel.count()) === 0) {
    await userModel.create({
      username: "admin",
      fullName: "admin",
      email: "admin@smartpharmacy.com",
      role: "ADMIN",
      passwordHash: await bcrypt.hash("admin123", 10),
      isDefault: 1,
    });
    console.log("[auth] created default admin: admin@smartpharmacy.com / admin123");
  }

  // 3. Open the door
  app.listen(env.port, () => console.log(`[api] listening on http://localhost:${env.port}/api`));
}

start();
