import fs from "node:fs";
import path from "node:path";
import multer from "multer";
import { uploadDir } from "../config/config.service.js";

const absoluteUploadDir = path.resolve(uploadDir);
fs.mkdirSync(absoluteUploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, absoluteUploadDir);
  },
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/\s+/g, "-");
    cb(null, `${Date.now()}-${safeName}`);
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
});
