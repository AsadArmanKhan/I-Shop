require("dotenv").config();
const path = require("path");
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const categoryRouter = require("./router/categoryRouter");
const colorRouter = require("./router/colorRouter");
const productRouter = require("./router/productRouter");
const adminRouter = require("./router/adminRouter");
const UserRouter = require("./router/userRouter");
const cartRouter = require("./router/cartRouter");
const OrderRouter = require("./router/orderRouter");

const server = express();
const PORT = process.env.PORT || 5000;

// Comma separated list, e.g. CORS_ORIGIN=https://i-shop.vercel.app,http://localhost:5173
const allowedOrigins = (process.env.CORS_ORIGIN || "*")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

server.use(
  cors({
    origin: allowedOrigins.includes("*") ? true : allowedOrigins,
    credentials: true,
  })
);

server.use(express.json());
server.use(express.static(path.join(__dirname, "public")));

server.get("/health", (req, res) => {
  res.json({
    status: "ok",
    db: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  });
});

server.use("/category", categoryRouter);
server.use("/color", colorRouter);
server.use("/product", productRouter);
server.use("/admin", adminRouter);
server.use("/user", UserRouter);
server.use("/cart", cartRouter);
server.use("/order", OrderRouter);

server.use((req, res) => {
  res.status(404).json({ msg: "Route not found", flag: 0 });
});

server.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  if (res.headersSent) return next(err);
  res.status(500).json({ msg: "Internal server error", flag: 0 });
});

// Listen first: if MongoDB is unreachable the HTTP server must still answer
// health checks, otherwise Railway/Render kill the deployment.
server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server is running on port ${PORT}`);
});

if (!process.env.MONGODB) {
  console.error("MONGODB connection string is missing");
} else {
  mongoose
    .connect(process.env.MONGODB, { dbName: "Ishop" })
    .then(() => console.log("Connected to MongoDB"))
    .catch((err) => console.error("Error connecting to MongoDB:", err.message));
}
