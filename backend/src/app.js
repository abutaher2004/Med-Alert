// =====================================================================
// app.js  -  builds the Express app (middleware + routes + error handler).
// Kept separate from server.js so the app can be tested without
// opening a network port.
// =====================================================================
import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import routes from "./routes/index.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";

const app = express();

app.use(cors({ origin: env.clientOrigin })); // allow the React dev server to call us
app.use(express.json({ limit: "100kb" }));    // read JSON request bodies

app.use("/api", routes);

app.use(notFound);      // unknown URL -> 404 JSON
app.use(errorHandler);  // every error ends up here

export default app;
