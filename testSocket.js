const { io } = require("socket.io-client");

const socket = io("http://localhost:5000");

socket.on("connect", () => {
  console.log("✅ Connected as worker:", socket.id);

  // 👇 JOIN WORKER ROOM (VERY IMPORTANT)
  socket.emit("joinWorker", "69f9de6ba5758e8e95aeab9d"); // your workerId
});

// 🔥 DEBUG EVERYTHING
socket.onAny((event, ...args) => {
  console.log("📡 Client received:", event, args);
});

socket.on("newBooking", (data) => {
  console.log("🔥 New Booking Received:", data);
});
socket.on("workerArrived", (data) => {
  console.log("📍 Worker Arrived:", data);
});

socket.on("workStarted", (data) => {
  console.log("🚀 Work Started:", data);
});

socket.on("workCompleted", (data) => {
  console.log("✅ Work Completed:", data);
});