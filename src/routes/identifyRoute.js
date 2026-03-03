import { identifyContact } from "../controllers/identifyController.js";
import express from "express";

const router = express.Router();

router.post("/identify", identifyContact);

export default router;

