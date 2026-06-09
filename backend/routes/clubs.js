import { Router } from "express";
import mongoose from "mongoose";
import Club from "../models/Club.js";
import User from "../models/User.js";
import auth from "../middleware/auth.js";

const router = Router();

// Get all clubs
/**
 * @route GET /api/clubs
 * @desc Get a list of all public clubs, with optional category and search filters
 * @access Public
 */
router.get("/", async (req, res) => {
  try {
    const { category, search } = req.query;
    // Only return public clubs by default
    let query = { isPrivate: false };

    if (category) query.category = category;
    if (search) query.name = { $regex: search, $options: "i" }; // Case-insensitive search

    const clubs = await Club.find(query)
      .populate("founder", "name email avatar")
      .populate("members.user", "name avatar")
      .sort({ createdAt: -1 }); // Sort by newest first

    res.json(clubs);
  } catch (err) {
    console.error("Error fetching all clubs:", err);
    res.status(500).json({ error: "Server Error: Failed to retrieve clubs." });
  }
});

// Get single club
/**
 * @route GET /api/clubs/:id
 * @desc Get details for a single club by ID
 * @access Public (access to private clubs should be handled by front-end logic)
 */
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id))
      return res.status(400).json({ message: "Invalid club id" });

    const club = await Club.findById(id)
      .populate("founder", "name email avatar bio")
      .populate("admins", "name email avatar")
      .populate("members.user", "name avatar")
      .populate("events") // Assuming 'events' is a reference to Event model
      .lean();
    if (!club) return res.status(404).json({ message: "Club not found" });
    return res.json(club);
  } catch (err) {
    console.error("Error fetching single club:", err);
    res.status(500).json({ error: "Server Error: Failed to retrieve club details." });
  }
});

// Create club
/**
 * @route POST /api/clubs
 * @desc Create a new club (no auth required)
 * @access Public
 */
router.post("/", async (req, res) => {
  try {
    const {
      name,
      description,
      founder, // optional now
      category,
      image = "",
      coverImage = "",
      tags = [],
      isPrivate = false,
      maxMembers = null,
      admins = [],
      members = [],
      events = [],
    } = req.body || {};

    if (!name || !description || !category) {
      return res.status(400).json({ message: "Missing required fields: name, description, category" });
    }

    const normalizedTags = Array.isArray(tags) ? tags : String(tags || "").split(",").map(t => t.trim()).filter(Boolean);

    const newClub = new Club({
      name,
      description,
      founder: mongoose.Types.ObjectId.isValid(founder) ? founder : undefined,
      category,
      image,
      coverImage,
      tags: normalizedTags,
      isPrivate: Boolean(isPrivate),
      maxMembers: maxMembers ? Number(maxMembers) : undefined,
      admins: Array.isArray(admins) ? admins : [],
      members: Array.isArray(members) ? members : [],
      events: Array.isArray(events) ? events : [],
    });

    await newClub.save();

    // If founder provided and valid, add refs (non-blocking)
    try {
      if (founder && mongoose.Types.ObjectId.isValid(founder)) {
        await User.findByIdAndUpdate(founder, { $push: { clubsHosted: newClub._id, clubsJoined: newClub._id } });
      }
    } catch (e) {
      console.warn("Could not update founder user refs:", e.message || e);
    }

    res.status(201).json(newClub);
  } catch (err) {
    console.error("Error creating club", err);
    if (err.code === 11000) {
      return res.status(409).json({ message: "Club with this name already exists" });
    }
    return res.status(500).json({ message: "Server error creating club" });
  }
});

// Update club
/**
 * @route PUT /api/clubs/:id
 * @desc Update an existing club (requires admin authorization)
 * @access Private
 */
router.put("/:id", auth, async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ msg: "Club not found" });

    // Check if the authenticated user is an admin of the club
    const isAdmin = club.admins.some((admin) => admin.toString() === req.userId);
    if (!isAdmin) return res.status(403).json({ msg: "Not authorized: Must be a club admin" });

    const updatedClub = await Club.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );

    res.json(updatedClub);
  } catch (err) {
    if (err.kind === "ObjectId") {
      return res.status(400).json({ msg: "Invalid Club ID format" });
    }
    if (err.name === "ValidationError") {
      return res.status(400).json({ error: err.message });
    }
    console.error("Error updating club:", err);
    res.status(500).json({ error: "Server Error: Failed to update club." });
  }
});

// Join club
/**
 * @route POST /api/clubs/:id/join
 * @desc Add authenticated user to the club members list
 * @access Private
 */
router.post("/:id/join", auth, async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ msg: "Club not found" });

    if (club.isPrivate) return res.status(403).json({ msg: "This club is private and requires an invitation" });

    const alreadyJoined = club.members.some((m) => m.user.toString() === req.userId);
    if (alreadyJoined) return res.status(400).json({ msg: "Already a member" });

    if (club.maxMembers && club.members.length >= club.maxMembers) {
      return res.status(400).json({ msg: "Club is full" });
    }

    // Add user as a regular member
    club.members.push({ user: req.userId, role: "member" });
    await club.save();
    await User.findByIdAndUpdate(req.userId, { $push: { clubsJoined: club._id } });

    res.json(club);
  } catch (err) {
    if (err.kind === "ObjectId") {
      return res.status(400).json({ msg: "Invalid Club ID format" });
    }
    console.error("Error joining club:", err);
    res.status(500).json({ error: "Server Error: Failed to join club." });
  }
});

// Leave club
/**
 * @route POST /api/clubs/:id/leave
 * @desc Remove authenticated user from the club members/admins list
 * @access Private
 */
router.post("/:id/leave", auth, async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ msg: "Club not found" });

    // Founders cannot leave their own club (must delete it instead)
    if (club.founder.toString() === req.userId) {
      return res.status(400).json({ msg: "Founder must delete the club instead of leaving it" });
    }

    // Remove user from members array
    club.members = club.members.filter((m) => m.user.toString() !== req.userId);
    // Remove user from admins array (if they were one)
    club.admins = club.admins.filter((admin) => admin.toString() !== req.userId);

    await club.save();

    // Update user's joined list
    await User.findByIdAndUpdate(req.userId, { $pull: { clubsJoined: club._id } });

    res.json(club);
  } catch (err) {
    if (err.kind === "ObjectId") {
      return res.status(400).json({ msg: "Invalid Club ID format" });
    }
    console.error("Error leaving club:", err);
    res.status(500).json({ error: "Server Error: Failed to leave club." });
  }
});

// Delete club
/**
 * @route DELETE /api/clubs/:id
 * @desc Delete a club (requires founder authorization)
 * @access Private
 */
router.delete("/:id", auth, async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ msg: "Club not found" });

    // Only the founder can delete the club
    if (club.founder.toString() !== req.userId) {
      return res.status(403).json({ msg: "Not authorized: Only the founder can delete the club" });
    }

    // Delete the club document
    await Club.findByIdAndDelete(req.params.id);

    // Clean up references in all User documents that were associated with the club
    await User.updateMany(
      { $or: [{ clubsJoined: club._id }, { clubsHosted: club._id }] },
      { $pull: { clubsJoined: club._id, clubsHosted: club._id } }
    );

    res.json({ msg: "Club deleted successfully" });
  } catch (err) {
    if (err.kind === "ObjectId") {
      return res.status(400).json({ msg: "Invalid Club ID format" });
    }
    console.error("Error deleting club:", err);
    res.status(500).json({ error: "Server Error: Failed to delete club." });
  }
});

export default router;
