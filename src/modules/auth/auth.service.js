import bcrypt from "bcrypt";
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { appUrl, jwtSecret, saltRounds } from "../../config/config.service.js";
import { AppError } from "../../middlewares/error.middleware.js";
import { sendEmail } from "../../services/email.service.js";
import { generateOTP } from "../../services/otp.service.js";
import User from "../user/user.model.js";

const OTP_EXPIRY_MINUTES = 5;
const RESET_LINK_EXPIRY_MINUTES = 15;
const RESET_ACCESS_EXPIRY_MINUTES = 10;

const normalizeEmail = (email = "") => email.trim().toLowerCase();

const buildResetLink = (email, token) => {
  const url = new URL("/auth/reset-password/access", appUrl);
  url.searchParams.set("email", email);
  url.searchParams.set("token", token);
  return url.toString();
};

export const createAuthToken = (user, secret = jwtSecret) =>
  jwt.sign({ id: user._id.toString(), email: user.email }, secret, {
    expiresIn: "1d",
  });

export const signup = async ({ firstName, lastName, email, password }) => {
  const normalizedEmail = normalizeEmail(email);

  if (!firstName || !lastName || !normalizedEmail || !password) {
    throw new AppError("First name, last name, email, and password are required", 400);
  }

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser?.isVerified) {
    throw new AppError("Email already exists", 409);
  }

  const otp = generateOTP();
  const hashedOtp = await bcrypt.hash(otp, saltRounds);
  const hashedPassword = await bcrypt.hash(password, saltRounds);
  const otpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

  if (existingUser) {
    existingUser.firstName = firstName.trim();
    existingUser.lastName = lastName.trim();
    existingUser.password = hashedPassword;
    existingUser.otp = hashedOtp;
    existingUser.otpExpiresAt = otpExpiresAt;
    await existingUser.save();
  } else {
    await User.create({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      otp: hashedOtp,
      otpExpiresAt,
      isVerified: false,
    });
  }

  await sendEmail({
    to: normalizedEmail,
    subject: "Verify your account",
    text: `Your OTP is ${otp}. It expires in 5 minutes.`,
    html: `<p>Your OTP is <strong>${otp}</strong>. It expires in 5 minutes.</p>`,
  });

  return { message: "Check your email for OTP" };
};

export const verifyOtp = async ({ email, otp }) => {
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail || !otp) {
    throw new AppError("Email and OTP are required", 400);
  }

  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (!user.otp || !user.otpExpiresAt || user.otpExpiresAt < new Date()) {
    throw new AppError("OTP expired", 400);
  }

  const matches = await bcrypt.compare(String(otp), user.otp);
  if (!matches) {
    throw new AppError("Invalid OTP", 400);
  }

  user.isVerified = true;
  user.otp = null;
  user.otpExpiresAt = null;
  await user.save();

  return { message: "Account verified" };
};

export const login = async ({ email, password }) => {
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail || !password) {
    throw new AppError("Email and password are required", 400);
  }

  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    throw new AppError("Invalid credentials", 401);
  }

  if (!user.isVerified) {
    throw new AppError("Please verify your account first", 403);
  }

  if (!user.password) {
    throw new AppError("Password login is unavailable for this account", 400);
  }

  const matches = await bcrypt.compare(password, user.password);
  if (!matches) {
    throw new AppError("Invalid credentials", 401);
  }

  return { token: createAuthToken(user) };
};

export const forgotPassword = async ({ email }) => {
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail) {
    throw new AppError("Email is required", 400);
  }

  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  user.passwordResetToken = crypto
    .createHash("sha256")
    .update(rawToken)
    .digest("hex");
  user.passwordResetExpiresAt = new Date(
    Date.now() + RESET_LINK_EXPIRY_MINUTES * 60 * 1000
  );
  await user.save();

  const resetLink = buildResetLink(user.email, rawToken);
  await sendEmail({
    to: user.email,
    subject: "Your password reset link",
    text: `Open this one-time link to reset your password: ${resetLink}`,
    html: `<p>Open this one-time link to reset your password:</p><p><a href="${resetLink}">${resetLink}</a></p>`,
  });

  return { message: "Check your email for the one-time access link" };
};

export const consumeResetLink = async ({ email, token }) => {
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail || !token) {
    throw new AppError("Email and token are required", 400);
  }

  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (!user.passwordResetToken || !user.passwordResetExpiresAt) {
    throw new AppError("Reset link is invalid", 400);
  }

  if (user.passwordResetExpiresAt < new Date()) {
    user.passwordResetToken = null;
    user.passwordResetExpiresAt = null;
    await user.save();
    throw new AppError("Reset link expired", 400);
  }

  const hashedToken = crypto
    .createHash("sha256")
    .update(String(token))
    .digest("hex");

  if (hashedToken !== user.passwordResetToken) {
    throw new AppError("Reset link is invalid", 400);
  }

  user.passwordResetToken = null;
  user.passwordResetExpiresAt = null;
  await user.save();

  const accessToken = jwt.sign(
    { id: user._id.toString(), email: user.email, purpose: "password-reset" },
    jwtSecret,
    { expiresIn: `${RESET_ACCESS_EXPIRY_MINUTES}m` }
  );

  return {
    message: "Reset link verified",
    accessToken,
    expiresInMinutes: RESET_ACCESS_EXPIRY_MINUTES,
  };
};

export const resetPassword = async ({ accessToken, newPassword }) => {
  if (!accessToken || !newPassword) {
    throw new AppError("Access token and new password are required", 400);
  }

  const decoded = jwt.verify(accessToken, jwtSecret);
  if (decoded.purpose !== "password-reset") {
    throw new AppError("Invalid reset access token", 400);
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  user.password = await bcrypt.hash(newPassword, saltRounds);
  await user.save();

  return { message: "Password reset successfully" };
};
