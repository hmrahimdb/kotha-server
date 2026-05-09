// models/Message.js
const mongoose = require("mongoose");
const chatSchema = require("./chatSchema");
const User = require("./userSchema");

const messageSchema = new mongoose.Schema({
  chatId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Chat",
  },
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  text: String,
  media: [
    {
      url: String,
      public_id: String,
      type: {
        type: String,
        enum: ["image", "video", "document", "audio"],
      },
    },
  ],
  seen: {
    type: Boolean,
    default: false,
  },
  status: {
    type: String,
    enum: ["sent", "delivered", "seen"],
    default: "sent",
  },
  deletedFor: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: []
  }],
  isDeleted: { type: Boolean, default: false },
  replyTo: { type: mongoose.Schema.Types.ObjectId, ref: "Message", default: null },
  isForwarded: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model("Message", messageSchema);