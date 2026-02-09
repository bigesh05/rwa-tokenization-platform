// backend/src/routes.ts
import { Router } from "express";
import {
  signup,
  login,
  linkWallet,
  getUserPortfolio,
  authenticate,
  onchainBuy,
  registerProperty,
} from "./controllers";

const router = Router();

/* =========================
   PUBLIC ROUTES
========================= */
router.post("/auth/signup", signup);
router.post("/auth/login", login);

/* =========================
   PROTECTED ROUTES
========================= */
router.post("/user/link-wallet", authenticate, linkWallet);
router.get("/user/portfolio", authenticate, getUserPortfolio);
router.post("/user/onchain-buy", authenticate, onchainBuy);
router.post("/user/register-property", authenticate, registerProperty);

export default router;
