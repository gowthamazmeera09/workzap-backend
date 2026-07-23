const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
const authRoutes =
  require("./routes/authRoutes");

require("dotenv").config();

const app = express();

// CREATE HTTP SERVER
const server = http.createServer(app);

// SOCKET.IO SETUP
const io = new Server(server, {
  cors: {
    origin: "*"
  }
});

app.use(cors());
app.use(express.json());
app.use(
  "/api/auth",
  authRoutes
);
app.use(
  "/api/admin",
  require("./routes/admin")
);

// PASS io TO ROUTES
app.use((req, res, next) => {

  req.io = io;

  next();

});

// SOCKET CONNECTION
io.on("connection", (socket) => {

  console.log("🟢 Connected:", socket.id);

  // ==========================
  // USER ROOM
  // ==========================
  socket.on("joinUser", (userId) => {

    socket.join(userId);

    console.log(`👤 User joined room: ${userId}`);

  });

  // ==========================
  // WORKER ROOM
  // ==========================
  socket.on("joinWorker", (workerId) => {

    socket.join(workerId);

    console.log(`👷 Worker joined room: ${workerId}`);

  });

  // ==========================
  // LIVE LOCATION
  // ==========================
  socket.on("workerLocationUpdate", (data) => {

    /**
     * data should contain
     *
     * {
     *    bookingId,
     *    userId,
     *    latitude,
     *    longitude
     * }
     */

    io.to(data.userId).emit(
      "workerLocationUpdated",
      data
    );

  });

  socket.onAny((event, ...args) => {

    console.log("📡", event, args);

  });

  socket.on("disconnect", () => {

    console.log("🔴 Disconnected:", socket.id);

  });

});

// ROUTES
const workerRoutes =
  require("./routes/workerRoutes");

const bookingRoutes =
  require("./routes/bookingRoutes")(io);

app.use("/api/workers", workerRoutes);

app.use("/api/bookings", bookingRoutes);

// TEST ROUTE
app.get("/", (req, res) => {

  res.send(
    "WorkZap API Running 🚀"
  );

});

// DATABASE
mongoose.connect(
  process.env.MONGO_URI
)
  .then(() => {

    console.log(
      "MongoDB Connected"
    );

  })
  .catch(err => {

    console.log(err);

  });

const PORT = 5000;

// START SERVER
server.listen(PORT, () => {

  console.log(
    `Server running with Socket.io at port ${PORT}`
  );

});