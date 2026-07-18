import express from "express";
import passport from "./config/passport.js";
import { connectDB } from "./config/connection.db.js";
import { NODE_ENV, port, uploadDir } from "./config/config.service.js";
import authRoutes from "./modules/auth/index.js";
import userRoutes from "./modules/user/index.js";
import messageRoutes from "./modules/message/message.controller.js";
import { errorHandler, notFoundHandler } from "./middlewares/error.middleware.js";

export const createApp = () => {
  const app = express();

  app.use(express.json());
  app.use(passport.initialize());
  app.use(`/${uploadDir}`, express.static(uploadDir));

  app.get("/", (req, res) => {
    res.json({
      message: "Saraha API is running",
      environment: NODE_ENV,
    });
  });

  app.use("/auth", authRoutes);
  app.use("/user", userRoutes);
  app.use("/messages", messageRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};

export const bootstrap = async () => {
  await connectDB();

  const app = createApp();
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
};
