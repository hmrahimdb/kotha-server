const chatSchema = require("../models/chatSchema");
const messageSchema = require("../models/messageSchema");
const User = require("../models/userSchema");

module.exports = (io, socket) => {

  // 👇 typing event
  socket.on("typing", (data) => {
    socket.to(data.chatId).emit("typing", {
      userId: data.userId,
      chatId: data.chatId,
    });
  });

  // 👇 stop typing event
  socket.on("stop_typing", (data) => {
    socket.to(data.chatId).emit("stop_typing", {
      userId: data.userId,
      chatId: data.chatId,
    });
  });




socket.on("mark_delivered", async (data) => {
 const result =  await messageSchema.updateMany(
    {
      chatId: data.chatId,
      senderId: { $ne: data.userId },
      status: "sent",
    },
    { $set: { status: "delivered" } }
  );

console.log("data",result);
});




socket.on("mark_seen", async (data) => {
  await messageSchema.updateMany(
    {
      chatId: data.chatId,
      senderId: { $ne: data.userId },
    },
    { $set: { status: "seen" } }
  );
});

  // ✅ FORWARD MESSAGE
 socket.on("forward_message", async ({ messageId, toUserId, senderId }) => {
  console.log("=== FORWARD START ===");
  console.log("messageId:", messageId);
  console.log("toUserId:", toUserId);
  console.log("senderId:", senderId);
  try {
    const original = await messageSchema.findById(messageId);

    if (!original) return;

    let chat = await chatSchema.findOne({
      participants: { $all: [senderId, toUserId] },
    });

    if (!chat) {
      chat = new chatSchema({
        participants: [senderId, toUserId],
        lastMessage: original.text || "📷 Media",
      });
      await chat.save();
    } else {
      chat.lastMessage = original.text || "📷 Media";
      await chat.save();
    }

    const forwarded = new messageSchema({
      chatId: chat._id,
      senderId,
      text: original.text || "",
      media: original.media || [],
      status: "sent",
      isForwarded: true,
      replyTo: null,
    });

    await forwarded.save();

    const msgPayload = {
      _id: forwarded._id,
      chatId: chat._id,
      senderId,
      text: forwarded.text,
      media: forwarded.media,
      status: "sent",
      isForwarded: true,
      replyTo: null,
      createdAt: forwarded.createdAt,
    };

    // ✅ chat room এ emit (sender দেখবে যদি সেই chat open থাকে)
    io.to(chat._id.toString()).emit("receive_message", msgPayload);

    // ✅ receiver এর personal room এ আলাদা emit (receiver যেখানেই থাকুক)
    io.to(toUserId.toString()).emit("receive_message", msgPayload);

    // ✅ receiver কে new_message notify করো (sidebar update এর জন্য)
    io.to(toUserId.toString()).emit("new_message");

  } catch (err) {
    console.error("forward_message error:", err);
  }
});



 // 🔵 USER CONNECTED
  socket.on("user_online", async (userId) => {
  const result =  await User.findByIdAndUpdate(userId, {
      isOnline: true,
    });

    socket.broadcast.emit("user_status", {
      userId,
      isOnline: true,
    });
  });


   // 🔴 USER DISCONNECT
  socket.on("disconnect", async () => {
    const userId = socket.userId; // (JWT থেকে set করতে হবে)

    if (!userId) return;

    await User.findByIdAndUpdate(userId, {
      isOnline: false,
      lastSeen: new Date(),
    });

    socket.broadcast.emit("user_status", {
      userId,
      isOnline: false,
      lastSeen: new Date(),
    });
  });














};