import { Router } from "express";
import mongoose from "mongoose";
import multer from "multer";
import path from "path";
import fs from "fs";

import Event from "../models/Event.js";
import Member from "../models/Member.js";

const router = Router();

// Ensure upload dir exists
const uploadDir = path.join(process.cwd(), "uploads", "members");
fs.mkdirSync(uploadDir, { recursive: true });

// Multer config (5MB limit, image only)
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) =>
    cb(null, `${Date.now()}-${file.originalname.replace(/\s+/g, "_")}`),
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new Error("Only image files are allowed"), false);
  },
});

// ✅ GET all events
router.get("/", async (req, res) => {
  try {
    const { category, status, search } = req.query;
    const query = {};
    if (category) query.category = category;
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { title: new RegExp(search, "i") },
        { description: new RegExp(search, "i") },
        { tags: new RegExp(search, "i") },
      ];
    }

    const events = await Event.find(query).sort({ date: 1 }).lean();
    res.json(events);
  } catch (err) {
    console.error("Error fetching events:", err);
    res.status(500).json({ message: "Server error fetching events" });
  }
});

// ✅ GET single event
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id))
      return res.status(400).json({ message: "Invalid event id" });

    const event = await Event.findById(id)
      .populate("host", "name email")
      .populate("attendees.user", "name email")
      .lean();

    if (!event) return res.status(404).json({ message: "Event not found" });
    res.json(event);
  } catch (err) {
    console.error("Error fetching event:", err);
    res.status(500).json({ message: "Server error fetching event" });
  }
});

// ✅ JOIN event
router.post("/:id/join", upload.single("screenshot"), async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id))
      return res.status(400).json({ message: "Invalid event id" });

    const { name, email, mobile, age } = req.body || {};
    const screenshotPath = req.file ? `/uploads/members/${req.file.filename}` : null;

    const event = await Event.findById(id);
    if (!event) return res.status(404).json({ message: "Event not found" });

    const isPaymentExpected = (event.price ?? 0) > 0 || !!event.qrPaymentImage;
    if (isPaymentExpected && !screenshotPath) {
      return res.status(400).json({
        message: "Payment proof (screenshot) is required to join this event.",
        requiresPayment: true,
        price: event.price,
      });
    }

    if (event.maxAttendees && event.attendees.length >= event.maxAttendees) {
      return res.status(400).json({ message: "Event is full" });
    }

    // Add to event attendees
    event.attendees.push({
      user: null,
      name,
      email,
      mobile,
      age: age ? Number(age) : undefined,
      paymentScreenshot: screenshotPath,
      joinedAt: new Date(),
    });
    await event.save();

    // Add to Member collection
    await Member.create({
      event: id,
      name,
      email,
      mobile,
      age: age ? Number(age) : undefined,
      screenshot: screenshotPath || "",
    });

    res.status(201).json({
      message: "Joined event successfully",
      attendeesCount: event.attendees.length,
    });
  } catch (err) {
    console.error("Error joining event:", err);
    if (err instanceof multer.MulterError)
      return res.status(400).json({ message: err.message });
    res.status(500).json({ message: "Server error joining event" });
  }
});

// ✅ CREATE event
router.post("/", async (req, res) => {
  try {
    const { title, description, category, date } = req.body;
    if (!title || !description || !category || !date)
      return res.status(400).json({ message: "Missing required fields" });

    const newEvent = new Event(req.body);
    await newEvent.save();
    res.status(201).json(newEvent);
  } catch (err) {
    console.error("Error creating event:", err);
    res.status(500).json({ message: "Server error creating event" });
  }
});

// ✅ UPDATE event
router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id))
      return res.status(400).json({ message: "Invalid event id" });

    const updatedEvent = await Event.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true,
    })
      .populate("host", "name email")
      .lean();

    if (!updatedEvent) return res.status(404).json({ message: "Event not found" });
    res.json(updatedEvent);
  } catch (err) {
    console.error("Error updating event:", err);
    res.status(500).json({ message: "Server error updating event" });
  }
});

export default router;
