class ErrorHandler extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
  }
}

export const notFound = (req, res) => {
  res.status(404).json({ success: false, message: `No route for ${req.method} ${req.originalUrl}` });
};

// eslint-disable-next-line no-unused-vars
export const errorMiddleware = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";

  // Prisma known errors
  if (err.code === "P2002") {
    statusCode = 409;
    const field = Array.isArray(err.meta?.target) ? err.meta.target.join(", ") : "field";
    message = `A record with this ${field} already exists.`;
  } else if (err.code === "P2025") {
    statusCode = 404;
    message = "Record not found.";
  } else if (err.code === "P2003") {
    statusCode = 409;
    message = "This record is still referenced by other data.";
  } else if (err.name === "PrismaClientInitializationError") {
    statusCode = 503;
    message = "Database is unreachable. Check DATABASE_URL.";
  }

  if (statusCode >= 500) console.error(err);

  res.status(statusCode).json({ success: false, message });
};

export default ErrorHandler;
