import express from "express";
import cors from "cors";
import identifyRoute from "./routes/identifyRoute.js";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("Hello, World!");
});

app.use("/identify", identifyRoute)

export default app;