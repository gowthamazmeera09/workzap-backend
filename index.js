require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");

const authRoutes = require("./routes/authRoutes");

const app = express();

// CREATE HTTP SERVER
const server = http.createServer(app);

// SOCKET.IO SETUP
const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

app.use(cors());
app.use(express.json());

// PASS io TO ROUTES
app.use((req, res, next) => {
  req.io = io;
  next();
});

// ROUTES
app.use("/api/auth", authRoutes);
app.use("/api/admin", require("./routes/admin"));

const workerRoutes = require("./routes/workerRoutes");
const bookingRoutes = require("./routes/bookingRoutes")(io);

app.use("/api/workers", workerRoutes);
app.use("/api/bookings", bookingRoutes);

// SOCKET CONNECTION
io.on("connection", (socket) => {
  console.log("🟢 Connected:", socket.id);

  socket.on("joinUser", (userId) => {
    socket.join(userId);
    console.log(`👤 User joined room: ${userId}`);
  });

  socket.on("joinWorker", (workerId) => {
    socket.join(workerId);
    console.log(`👷 Worker joined room: ${workerId}`);
  });

  socket.on("workerLocationUpdate", (data) => {
    io.to(data.userId).emit("workerLocationUpdated", data);
  });

  socket.onAny((event, ...args) => {
    console.log("📡", event, args);
  });

  socket.on("disconnect", () => {
    console.log("🔴 Disconnected:", socket.id);
  });
});

// TEST ROUTE
app.get("/", (req, res) => {
  res.send("WorkZap API Running 🚀");
});

// DEBUG (Remove after testing)
console.log("MONGO_URI:", process.env.MONGO_URI ? "Loaded" : "Missing");
console.log("EMAIL_USER:", process.env.EMAIL_USER);
console.log("EMAIL_PASS:", process.env.EMAIL_PASS ? "Loaded" : "Missing");

// DATABASE
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("✅ MongoDB Connected");
  })
  .catch((err) => {
    console.error("❌ MongoDB Error:", err);
  });

const PORT = process.env.PORT || 5000;

// START SERVER
server.listen(PORT, () => {
  console.log(`🚀 Server running with Socket.io at port ${PORT}`);
});