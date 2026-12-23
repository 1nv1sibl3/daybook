import express from "express";
import app from "./app.ts";
const env = process.env;
app.use("/samples", express.static("samples"));
app.use(express.static("dist"));
app.get("/faculty", (_req, res) =>
  res.sendFile("index.html", { root: "dist" }),
);
export const server = app.listen(
  Number(env.PORT || 4173),
  env.HOST || "127.0.0.1",
  () => {
    const addr = server.address();
    if (addr && typeof addr !== "string")
      console.log("Daybook listening on port", addr.port);
  },
);
