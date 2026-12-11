import express from "express";
import {
  getChatbotOrders,
  searchChatbotProducts,
} from "../controllers/chatbot.controller.js";
import verifyUser from "../middlewares/authentication2.js";

const router = express.Router();

router.get("/chatbot/products", searchChatbotProducts);
router.get("/chatbot/orders", verifyUser, getChatbotOrders);

export default router;
