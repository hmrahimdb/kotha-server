// models/Chat.js
const mongoose = require("mongoose");
const User = require("./userSchema");

const chatSchema = new mongoose.Schema({
  participants: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  ],
  lastMessage: String,
}, { timestamps: true });

module.exports = mongoose.model("Chat", chatSchema);