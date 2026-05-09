const chatSchema = require("../models/chatSchema");
const messageSchema = require("../models/messageSchema");
const { getIO } = require("../socket");

// ─── Create Message (text + media + reply) ─────────────────────────────────────
exports.createChatPostController = async (req, res, next) => {
  try {
    const senderId = req.user.id;
    const { receiverId, message, media, type, replyTo } = req.body; // ✅ replyTo

    if (!receiverId || !senderId) {
      return res.status(400).json({ error: "Invalid request data" });
    }

    if (!message?.trim() && (!media || media.length === 0)) {
      return res.status(400).json({ error: "Message or media required" });
    }

    let chat = await chatSchema.findOne({
      participants: { $all: [senderId, receiverId] },
    });

    if (!chat) {
      chat = new chatSchema({
        participants: [senderId, receiverId],
        lastMessage: message || "📷 Media",
      });
      await chat.save();
    } else {
      chat.lastMessage = message || "📷 Media";
      await chat.save();
    }

    const newMessage = new messageSchema({
      chatId: chat._id,
      senderId,
      text: message || "",
      media: media || [],
      status: "sent",
      replyTo: replyTo || null, // ✅ reply save
    });

    await newMessage.save();

    // ✅ replyTo populate করে socket-এ পাঠাও
    const populatedMessage = await messageSchema
      .findById(newMessage._id)
      .populate("replyTo", "text media senderId");

    const io = getIO();

    io.to(chat._id.toString()).emit("receive_message", {
      chatId: chat._id,
      senderId,
      text: message || "",
      media: media || [],
      createdAt: newMessage.createdAt,
      _id: newMessage._id,
      status: "sent",
      replyTo: populatedMessage.replyTo || null, // ✅
    });

    io.to(receiverId.toString()).emit("new_message");

    res.status(200).json({ chat, message: populatedMessage });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ─── Get Messages (deletedFor filter + replyTo populate) ──────────────────────
exports.getMessages = async (req, res) => {
  try {
    const senderId = req.user.id;
    const receiverId = req.params.id;

    const chat = await chatSchema.findOne({
      participants: { $all: [senderId, receiverId] },
    });

    if (!chat) {
      return res.status(200).json([]);
    }

    let messages = await messageSchema
      .find({ chatId: chat._id })
      .populate("replyTo", "text media senderId") // ✅ replyTo populate
      .sort({ createdAt: 1 });

    // ✅ "delete for me" — এই user-এর জন্য delete হওয়া messages বাদ দাও
    messages = messages.filter(
      (m) =>
        !m.deletedFor?.some((id) => id.toString() === senderId.toString())
    );

    res.status(200).json(messages);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ─── Delete Message ────────────────────────────────────────────────────────────
// DELETE /api/chat/message/:messageId
// Body: { deleteFor: "me" | "everyone" }
exports.deleteMessageController = async (req, res) => {
  try {
    const userId = req.user.id;
    const { messageId } = req.params;
    const { deleteFor } = req.body;

    if (!messageId || !deleteFor) {
      return res.status(400).json({ error: "messageId and deleteFor required" });
    }

    const message = await messageSchema.findById(messageId);
    if (!message) {
      return res.status(404).json({ error: "Message not found" });
    }

    const io = getIO();

    // ── Delete for Everyone ──────────────────────────────────────────────────
    if (deleteFor === "everyone") {
      if (message.senderId.toString() !== userId.toString()) {
        return res
          .status(403)
          .json({ error: "Only sender can delete for everyone" });
      }

      message.isDeleted = true;
      message.text = "";
      message.media = [];
      await message.save();

      // Room-এর সবাইকে জানাও
      io.to(message.chatId.toString()).emit("message_deleted", {
        messageId: message._id.toString(),
        deleteFor: "everyone",
      });

      return res.status(200).json({ success: true, deleteFor: "everyone" });
    }

    // ── Delete for Me ────────────────────────────────────────────────────────
    if (deleteFor === "me") {
      const alreadyDeleted = message.deletedFor?.some(
        (id) => id.toString() === userId.toString()
      );

      if (!alreadyDeleted) {
        message.deletedFor.push(userId);
        await message.save();
      }

      // শুধু এই user-কে জানাও
      io.to(userId.toString()).emit("message_deleted", {
        messageId: message._id.toString(),
        deleteFor: "me",
      });

      return res.status(200).json({ success: true, deleteFor: "me" });
    }

    res.status(400).json({ error: "Invalid deleteFor value" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ─── Mark Seen ─────────────────────────────────────────────────────────────────
exports.markSeenController = async (req, res) => {
  const senderId = req.user.id;

  try {
    const { chatId } = req.params;

    const chat = await chatSchema.findById(chatId);

    if (!chat) {
      return res.status(404).json({ message: "Chat not found" });
    }

    const otherUser = chat.participants.find(
      (id) => id.toString() !== senderId
    );

    if (!otherUser) {
      return res.status(400).json({ message: "Other user not found" });
    }

    await messageSchema.updateMany(
      { chatId, senderId: otherUser, seen: false },
      { $set: { seen: true } }
    );

    res.json({ success: true });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error marking seen" });
  }
};
