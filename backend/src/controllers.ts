// backend/src/controllers.ts
import { Request, Response, NextFunction } from "express";
import  prisma  from "./db";
import { hash, compare } from "bcryptjs";
import * as jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "supersecret";


/* =========================
   AUTH MIDDLEWARE
========================= */
export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  console.log("AUTH HEADER 👉", header);

  if (!header) return res.status(401).json({ error: "Unauthorized" });

  const token = header.split(" ")[1];
  console.log("TOKEN 👉", token);

  if (!token) return res.status(401).json({ error: "Unauthorized" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
    console.log("DECODED 👉", decoded);

    (req as any).user = { id: decoded.userId };
    console.log("REQ.USER SET 👉", (req as any).user);

    next();
  } catch (err) {
    console.log("JWT ERROR 👉", err);
    return res.status(401).json({ error: "Invalid token" });
  }
};


/* =========================
   SIGNUP
========================= */
export const signup = async (req: Request, res: Response) => {
  try {
    let { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ error: "Email and password required" });

    email = email.toLowerCase().trim();
    const hashedPassword = await hash(password, 12);

    const user = await prisma.user.create({
      data: { email, password: hashedPassword },
    });

    return res.status(201).json({ message: "User created", userId: user.id });
  } catch (err: any) {
    console.error("SIGNUP ERROR 👉", err);
    if (err.code === "P2002") {
      return res.status(409).json({ error: "Email already exists" });
    }
    return res.status(500).json({ error: "Signup failed", debug: err.message });
  }
};

/* =========================
   LOGIN
========================= */
export const login = async (req: Request, res: Response) => {
  try {
    let { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ error: "Email and password required" });

    email = email.toLowerCase().trim();

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        wallets: true,
        portfolios: { include: { transactions: true } },
      },
    });

    if (!user) return res.status(401).json({ error: "Invalid credentials" });

    const valid = await compare(password, user.password);
    if (!valid) return res.status(401).json({ error: "Invalid credentials" });

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: "7d" });

    return res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        wallets: user.wallets,
        portfolios: user.portfolios,
      },
    });
  } catch (err: any) {
    console.error("LOGIN ERROR 👉", err);
    return res.status(500).json({ error: "Login failed", debug: err.message });
  }
};

/* =========================
   LINK WALLET
========================= */
export const linkWallet = async (req: Request, res: Response) => {
  try {
    const { walletAddress } = req.body;
    const userId = (req as any).user?.id;

    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    if (!walletAddress) return res.status(400).json({ error: "Wallet address required" });

    const existing = await prisma.wallet.findUnique({
      where: { userId_address: { userId, address: walletAddress } },
    });

    if (existing) return res.status(400).json({ error: "Wallet already linked" });

    const wallet = await prisma.wallet.create({
      data: { address: walletAddress, userId },
    });

    res.json({ message: "Wallet linked", wallet });
  } catch (err: any) {
    console.error("LINK WALLET ERROR 👉", err);
    res.status(500).json({ error: "Could not link wallet" });
  }
};

/* =========================
   GET USER PORTFOLIO
========================= */
export const getUserPortfolio = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        wallets: true,
        portfolios: { include: { transactions: true } },
      },
    });

    if (!user) return res.status(404).json({ error: "User not found" });

    const portfolios = user.portfolios.map((p) => ({
      ...p,
      value: (p.amount || 0) * (p.price || 0),
      transactions: p.transactions.sort(
        (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
      ),
    }));

    res.json({
      id: user.id,
      email: user.email,
      wallets: user.wallets,
      portfolios,
    });
  } catch (err: any) {
    console.error("GET PORTFOLIO ERROR 👉", err);
    res.status(500).json({ error: "Failed to fetch portfolio" });
  }
};

/* =========================
   REGISTER PROPERTY
========================= */
export const registerProperty = async (req: Request, res: Response) => {
  try {
    const { token, tokenAddress, property, price } = req.body;
    const userId = (req as any).user?.id;

    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    if (!token || !tokenAddress || !property || !price)
      return res
        .status(400)
        .json({ error: "token, tokenAddress, property, price are required" });

    let portfolio = await prisma.portfolio.findFirst({ where: { userId, tokenAddress } });

    if (!portfolio) {
      portfolio = await prisma.portfolio.create({
        data: {
          userId,
          token,
          tokenAddress,
          property,
          amount: 0,
          price: Number(price),
          value: 0,
        },
      });
    } else {
      portfolio = await prisma.portfolio.update({
        where: { id: portfolio.id },
        data: { price: Number(price), value: portfolio.amount * Number(price) },
      });
    }

    const transaction = await prisma.transaction.create({
      data: {
        type: "Register",
        amount: 0,
        txHash: `register-${tokenAddress}`,
        status: "confirmed",
        userId,
        portfolioId: portfolio.id,
      },
    });

    res.json({ message: "Property registered successfully", portfolio, transaction });
  } catch (err: any) {
    console.error("REGISTER PROPERTY ERROR 👉", err);
    res.status(500).json({ error: "Property registration failed" });
  }
};

/* =========================
   ONCHAIN BUY
========================= */
export const onchainBuy = async (req: Request, res: Response) => {
  try {
    const { txHash, tokenAddress, amount, price } = req.body;
    const userId = (req as any).user?.id;

    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    if (!txHash || !tokenAddress || !amount || !price)
      return res.status(400).json({ error: "txHash, tokenAddress, amount, price are required" });

    // Map dummy properties by tokenAddress
    const dummyProperties = [
      { name: "London Commercial Tower", token: "LCOMM", tokenAddress: "0xTOKEN1" },
      { name: "Dubai Marina Apartment", token: "DMAPT", tokenAddress: "0xTOKEN2" },
      { name: "New York Times Square Office", token: "NYTSQ", tokenAddress: "0xTOKEN3" },
    ];

    const property = dummyProperties.find((p) => p.tokenAddress === tokenAddress);

    const existingTx = await prisma.transaction.findUnique({ where: { txHash } });
    if (existingTx) return res.status(409).json({ error: "Transaction already recorded" });

    let portfolio = await prisma.portfolio.findFirst({ where: { userId, tokenAddress } });

    if (!portfolio) {
      portfolio = await prisma.portfolio.create({
        data: {
          userId,
          tokenAddress,
          token: property?.token || "UNKNOWN",
          property: property?.name || "UNKNOWN",
          amount: Number(amount),
          price: Number(price),
          value: Number(amount) * Number(price),
        },
      });
    } else {
      portfolio = await prisma.portfolio.update({
        where: { id: portfolio.id },
        data: {
          amount: portfolio.amount + Number(amount),
          price: Number(price),
          value: (portfolio.amount + Number(amount)) * Number(price),
          token: property?.token || portfolio.token,
          property: property?.name || portfolio.property,
        },
      });
    }

    const transaction = await prisma.transaction.create({
      data: {
        type: "Buy",
        amount: Number(amount),
        txHash,
        status: "pending",
        userId,
        portfolioId: portfolio.id,
      },
    });

    res.json({ message: "Transaction recorded as pending", transaction, portfolio });
  } catch (err: any) {
    console.error("ONCHAIN BUY ERROR 👉", err);
    res.status(500).json({ error: "Failed to record transaction" });
  }
};
