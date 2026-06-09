// --- Imports ---
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import { createServer } from "http";
import { Server } from "socket.io";

// --- Route Imports ---
import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/users.js";
import eventRoutes from "./routes/events.js";
import clubRoutes from "./routes/clubs.js";

// --- Environment Variables ---
dotenv.config();

// --- App Setup ---
const app = express();
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- Routes ---
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/clubs", clubRoutes);

// --- Health Check ---
app.get("/", (req, res) => {
  res.json({ message: "CampusConnect API is running" });
});

// --- MongoDB Connection ---
const MONGO_URI =
  process.env.MONGODB_URI ||
  process.env.MONGO_URI ||
  "mongodb://127.0.0.1:27017/campusconnect";

(async () => {
  try {
    console.log("Connecting to MongoDB...");
    await mongoose.connect(MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 30000,
    });
    console.log("✅ MongoDB connected");
  } catch (err) {
    console.error("❌ MongoDB Connection Error:", err.message || err);
  }
})();

// --- HTTP + Socket.IO Server Setup ---
const PORT = process.env.PORT || 8000;
const server = createServer(app);

// --- Initialize Socket.IO ---
const io = new Server(server, {
  cors: {
    origin: CLIENT_URL,
    methods: ["GET", "POST"],
  },
});

// --- Socket.IO Handlers ---
io.on("connection", (socket) => {
  console.log("🟢 New client connected:", socket.id);

  // join a club room
  socket.on("club:join", ({ clubId }) => {
    if (!clubId) return;
    socket.join(clubId);
    console.log(`👥 ${socket.id} joined room ${clubId}`);
  });

  // typing indicator
  socket.on("club:typing", ({ clubId, typing }) => {
    if (!clubId) return;
    socket.to(clubId).emit("club:typing", { userId: socket.id, typing });
  });

  // message handler
  socket.on("club:message", (msg, ack) => {
    const { clubId, text, _tempId } = msg || {};
    if (!clubId || !text) return;
    console.log(`💬 Message in club ${clubId}: ${text}`);

    // broadcast to other users in same room
    socket.to(clubId).emit("club:message", msg);

    // send back ack confirmation
    if (ack) ack({ status: "ok", received: true, _tempId });
  });

  // leave room
  socket.on("club:leave", ({ clubId }) => {
    if (!clubId) return;
    socket.leave(clubId);
    console.log(`🚪 ${socket.id} left room ${clubId}`);
  });

  // disconnect
  socket.on("disconnect", () => {
    console.log("🔴 Disconnected:", socket.id);
  });
});

// --- Start Server ---
server.listen(PORT, () => {
  console.log(`✅ HTTP + WebSocket server running on port ${PORT}`);
});
