import express from "express";
import cors from "cors";
import router from "./routes/register.routes.js";
import loginRoutes from "./routes/login.routes.js";
import contactRoutes from "./routes/contact.routes.js";

const app = express();

app.use(express.json());
app.use(cors());

// ── Routes ─────────────────────────────────────

app.use("/api", router);
app.use("/api", loginRoutes);
app.get("/test", (req, res) => {
  res.send("App is working!");
});
app.use("/api", contactRoutes);

export default app;
