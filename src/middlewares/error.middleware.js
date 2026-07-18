export class AppError extends Error {
  constructor(message, status = 500) {
    super(message);
    this.status = status;
  }
}

export const notFoundHandler = (req, res) => {
  res.status(404).json({ message: "Invalid application routing" });
};

export const errorHandler = (error, req, res, next) => {
  const status = error.status || 500;

  res.status(status).json({
    message: error.message || "Something went wrong",
  });
};
