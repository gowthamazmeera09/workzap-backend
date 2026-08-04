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

app.get("/delete-account", (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Delete WorkZap Account</title>
      <style>
        body{
          font-family: Arial, sans-serif;
          max-width:700px;
          margin:auto;
          padding:40px;
          line-height:1.6;
        }
        h1{
          color:#1a73e8;
        }
      </style>
    </head>
    <body>

      <h1>Delete Your WorkZap Account</h1>

      <p>
        WorkZap allows users to permanently delete their account and associated data.
      </p>

      <h2>How to delete your account</h2>

      <ol>
        <li>Open the WorkZap app.</li>
        <li>Go to <b>Profile</b>.</li>
        <li>Tap <b>Delete Account</b>.</li>
        <li>Confirm the deletion.</li>
      </ol>

      <h2>Data deleted</h2>

      <ul>
        <li>User account</li>
        <li>Profile information</li>
        <li>Phone number</li>
        <li>Profile picture</li>
        <li>Uploaded work details</li>
        <li>Messages</li>
        <li>Location information</li>
      </ul>

      <p>
        Data required by law may be retained for a limited period.
      </p>

      <h2>Need help?</h2>

      <p>
        Contact:
        gowthamazmeera@gmail.com
      </p>

    </body>
    </html>
  `);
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