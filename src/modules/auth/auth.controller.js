import { Router } from "express";
import passport, { isGoogleAuthConfigured } from "../../config/passport.js";
import {
  consumeResetLink,
  forgotPassword,
  login,
  resetPassword,
  signup,
  verifyOtp,
} from "./auth.service.js";

const router = Router();

router.post("/signup", async (req, res, next) => {
  try {
    const result = await signup(req.body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

router.post("/verify", async (req, res, next) => {
  try {
    const result = await verifyOtp(req.body);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const result = await login(req.body);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post("/forgot-password", async (req, res, next) => {
  try {
    const result = await forgotPassword(req.body);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.get("/reset-password/access", async (req, res, next) => {
  try {
    const result = await consumeResetLink(req.query);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post("/reset-password", async (req, res, next) => {
  try {
    const result = await resetPassword(req.body);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

if (isGoogleAuthConfigured) {
  router.get(
    "/google",
    passport.authenticate("google", { scope: ["profile", "email"], session: false })
  );

  router.get(
    "/google/callback",
    passport.authenticate("google", { session: false }),
    (req, res) => {
      res.json({
        message: "Google login successful",
        token: req.user.token,
        user: req.user.user,
      });
    }
  );
} else {
  router.get("/google", (req, res) => {
    res.status(503).json({
      message: "Google auth is not configured",
      requiredEnv: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"],
    });
  });

  router.get("/google/callback", (req, res) => {
    res.status(503).json({
      message: "Google auth is not configured",
      requiredEnv: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"],
    });
  });
}

export default router;
