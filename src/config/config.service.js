import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

const rootDir = process.cwd();
const nodeEnv = process.env.NODE_ENV || "development";

const envFiles = [
  path.join(rootDir, ".env"),
  path.join(rootDir, `.env.${nodeEnv}`),
];

for (const envFile of envFiles) {
  if (fs.existsSync(envFile)) {
    dotenv.config({ path: envFile, override: false });
  }
}

const toNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const NODE_ENV = nodeEnv;
export const isProduction = NODE_ENV === "production";
export const isTest = NODE_ENV === "test";

export const port = toNumber(process.env.PORT, 3000);
export const mongoUri =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/saraha-assignment";

export const jwtSecret = process.env.JWT_SECRET || "super-secret-dev-key";
export const saltRounds = toNumber(process.env.SALT_ROUNDS, 10);

export const appUrl =
  process.env.APP_URL || `http://127.0.0.1:${port}`;

export const googleClientId = process.env.GOOGLE_CLIENT_ID || "";
export const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET || "";
export const googleCallbackUrl =
  process.env.GOOGLE_CALLBACK_URL || `${appUrl}/auth/google/callback`;

export const mailMode = process.env.MAIL_MODE || "memory";
export const mailHost = process.env.MAIL_HOST || "smtp.gmail.com";
export const mailPort = toNumber(process.env.MAIL_PORT, 587);
export const mailSecure = process.env.MAIL_SECURE === "true";
export const mailUser = process.env.EMAIL_USER || "";
export const mailPass = process.env.EMAIL_PASS || "";
export const mailFrom = process.env.EMAIL_FROM || mailUser || "no-reply@example.com";

export const uploadDir = process.env.UPLOAD_DIR || "uploads";
