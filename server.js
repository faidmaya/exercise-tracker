const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");
const User = require("./models/user");

dotenv.config();

const app = express();

// Middleware
app.use(cors({ origin: "*" }));
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static("public"));

// MongoDB Connection
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("❌ MongoDB connection error:", err));

// Routes
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ➤ Create user
app.post("/api/users", async (req, res) => {
  try {
    const user = new User({ username: req.body.username });
    const saved = await user.save();
    res.json({ username: saved.username, _id: saved._id });
  } catch (err) {
    res.json({ error: "Failed to create user" });
  }
});

// ➤ Get all users
app.get("/api/users", async (req, res) => {
  const users = await User.find({}, "username _id");
  res.json(users);
});

// ➤ Add exercise
app.post("/api/users/:_id/exercises", async (req, res) => {
  try {
    const { description, duration, date } = req.body;
    const user = await User.findById(req.params._id);
    if (!user) return res.json({ error: "User not found" });

    const newExercise = {
      description,
      duration: parseInt(duration),
      date: date ? new Date(date).toDateString() : new Date().toDateString(),
    };

    user.log.push(newExercise);
    await user.save();

    res.json({
      username: user.username,
      description: newExercise.description,
      duration: newExercise.duration,
      date: newExercise.date,
      _id: user._id,
    });
  } catch (err) {
    res.json({ error: "Failed to add exercise" });
  }
});

// ➤ Get logs
app.get("/api/users/:_id/logs", async (req, res) => {
  const { from, to, limit } = req.query;
  const user = await User.findById(req.params._id);
  if (!user) return res.json({ error: "User not found" });

  let logs = user.log;

  if (from) logs = logs.filter((e) => new Date(e.date) >= new Date(from));
  if (to) logs = logs.filter((e) => new Date(e.date) <= new Date(to));
  if (limit) logs = logs.slice(0, +limit);

  res.json({
    username: user.username,
    count: logs.length,
    _id: user._id,
    log: logs.map((e) => ({
      description: e.description,
      duration: e.duration,
      date: e.date,
    })),
  });
});

// Start Server
const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`🚀 Server running on port ${port}`));
