import bcrypt from "bcrypt";
import fs from "node:fs/promises";
import { saltRounds } from "../../config/config.service.js";
import { AppError } from "../../middlewares/error.middleware.js";
import User from "./user.model.js";

const toPublicPath = (filePath) => filePath.replace(/\\/g, "/");

const removeFileIfExists = async (filePath) => {
  if (!filePath) return;

  await fs.unlink(filePath).catch((error) => {
    if (error.code !== "ENOENT") {
      throw error;
    }
  });
};

const sanitizeUser = (user) => ({
  _id: user._id,
  firstName: user.firstName,
  lastName: user.lastName,
  email: user.email,
  role: user.role,
  profilePicture: user.profilePicture,
  coverPictures: user.coverPictures,
  gallery: user.gallery,
  profileVisitCount: user.profileVisitCount,
});

export const getOwnProfile = async (user) => sanitizeUser(user);

export const updateProfile = async (userId, { firstName, lastName }) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (firstName) user.firstName = firstName.trim();
  if (lastName) user.lastName = lastName.trim();

  await user.save();
  return sanitizeUser(user);
};

export const updatePassword = async (userId, { currentPassword, newPassword }) => {
  if (!currentPassword || !newPassword) {
    throw new AppError("Current password and new password are required", 400);
  }

  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (!user.password) {
    throw new AppError("Password change is unavailable for this account", 400);
  }

  const matches = await bcrypt.compare(currentPassword, user.password);
  if (!matches) {
    throw new AppError("Current password is incorrect", 400);
  }

  user.password = await bcrypt.hash(newPassword, saltRounds);
  await user.save();
};

export const uploadProfilePicture = async (userId, filePath) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const normalizedPath = toPublicPath(filePath);

  if (user.profilePicture) {
    user.gallery.push(user.profilePicture);
  }

  user.profilePicture = normalizedPath;
  await user.save();

  return {
    message: "Profile picture uploaded successfully",
    profilePicture: user.profilePicture,
    gallery: user.gallery,
  };
};

export const deleteProfilePicture = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (!user.profilePicture) {
    throw new AppError("Profile picture not found", 404);
  }

  await removeFileIfExists(user.profilePicture);
  user.profilePicture = null;
  await user.save();

  return { message: "Profile picture deleted successfully" };
};

export const uploadCoverPictures = async (userId, filePaths) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const newPaths = filePaths.map(toPublicPath);
  const total = user.coverPictures.length + newPaths.length;

  if (total !== 2) {
    throw new AppError("Cover pictures total must equal 2", 400);
  }

  user.coverPictures = [...user.coverPictures, ...newPaths];
  await user.save();

  return {
    message: "Cover pictures uploaded successfully",
    coverPictures: user.coverPictures,
  };
};

export const visitProfile = async (userId) => {
  const user = await User.findByIdAndUpdate(
    userId,
    { $inc: { profileVisitCount: 1 } },
    { returnDocument: "after" }
  ).select("firstName lastName email profilePicture coverPictures gallery");

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user;
};

export const getProfileVisitCount = async (userId) => {
  const user = await User.findById(userId).select("profileVisitCount");
  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user.profileVisitCount;
};
