const { Schema, model } = require("mongoose");

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,

    },

    username: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    bio: String,

    firebaseUid: {
      type: String,
      required: true,
      unique: true,
    },

    photo: {
      url: { type: String, default: "" },
      publicId: { type: String, default: "" },
    },

    coverPhoto: {
      url: { type: String, default: "" },
      publicId: { type: String, default: "" },
    },

    isOnline: {
      type: Boolean,
      default: false,
    },

    lastSeen: {
      type: Number,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const User = model("User", userSchema);

module.exports = User;