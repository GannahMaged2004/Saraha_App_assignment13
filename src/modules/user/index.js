import fs from "node:fs/promises";
import path from "node:path";
import { Router } from "express";
import { authMiddleware, authorize } from "../../middlewares/auth.middleware.js";
import { upload } from "../../middlewares/upload.middleware.js";
import {
  deleteProfilePicture,
  getOwnProfile,
  getProfileVisitCount,
  updatePassword,
  updateProfile,
  uploadCoverPictures,
  uploadProfilePicture,
  visitProfile,
} from "./user.service.js";

const router = Router();

const fileToPublicPath = (filePath) =>
  path.relative(process.cwd(), filePath).replace(/\\/g, "/");

const cleanupFiles = async (files = []) => {
  await Promise.all(
    files.map((file) =>
      fs.unlink(path.resolve(file.path)).catch((error) => {
        if (error.code !== "ENOENT") {
          throw error;
        }
      })
    )
  );
};

const flattenFiles = (files) => {
  if (!files) return [];
  if (Array.isArray(files)) return files;
  return Object.values(files).flat();
};

router.get("/", (req, res) => {
  res.json({ message: "User route working" });
});

router.get("/profile", authMiddleware, async (req, res, next) => {
  try {
    const user = await getOwnProfile(req.user);
    res.json({ user });
  } catch (error) {
    next(error);
  }
});

router.patch("/profile", authMiddleware, async (req, res, next) => {
  try {
    const user = await updateProfile(req.user._id, req.body);
    res.json({
      message: "Profile updated successfully",
      user,
    });
  } catch (error) {
    next(error);
  }
});

router.patch("/password", authMiddleware, async (req, res, next) => {
  try {
    await updatePassword(req.user._id, req.body);
    res.json({ message: "Password updated successfully" });
  } catch (error) {
    next(error);
  }
});

router.get("/profile/:id/visits", authMiddleware, authorize("admin"), async (req, res, next) => {
  try {
    const profileVisitCount = await getProfileVisitCount(req.params.id);
    res.json({ profileVisitCount });
  } catch (error) {
    next(error);
  }
});

router.get("/profile/:id", async (req, res, next) => {
  try {
    const user = await visitProfile(req.params.id);
    res.json({
      message: "Profile",
      user,
    });
  } catch (error) {
    next(error);
  }
});

router.post(
  "/cover-pictures",
  authMiddleware,
  upload.fields([
    { name: "coverPictures", maxCount: 2 },
    { name: "coverImages", maxCount: 2 },
    { name: "images", maxCount: 2 },
    { name: "image", maxCount: 2 },
  ]),
  async (req, res, next) => {
    try {
      const files = flattenFiles(req.files);
      const result = await uploadCoverPictures(
        req.user._id,
        files.map((file) => fileToPublicPath(file.path))
      );
      res.json(result);
    } catch (error) {
      await cleanupFiles(flattenFiles(req.files));
      next(error);
    }
  }
);

router.post(
  "/profile-picture",
  authMiddleware,
  upload.single("image"),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "Profile picture is required" });
      }

      const result = await uploadProfilePicture(
        req.user._id,
        fileToPublicPath(req.file.path)
      );
      res.json(result);
    } catch (error) {
      await cleanupFiles(req.file ? [req.file] : []);
      next(error);
    }
  }
);

router.delete("/profile-picture", authMiddleware, async (req, res, next) => {
  try {
    const result = await deleteProfilePicture(req.user._id);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.get("/admin", authMiddleware, authorize("admin"), (req, res) => {
  res.json({ message: "Welcome admin" });
});

router.post("/upload", authMiddleware, upload.single("image"), (req, res) => {
  res.json({
    message: "Uploaded successfully",
    file: req.file
      ? {
          ...req.file,
          path: fileToPublicPath(req.file.path),
        }
      : null,
  });
});

export default router;
