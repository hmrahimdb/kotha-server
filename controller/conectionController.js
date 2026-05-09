// controller/connectionController.js

const User = require("../models/userSchema");
const ConnectionSchema = require("../models/connection");
const chatSchema = require("../models/chatSchema");
const messageSchema = require("../models/messageSchema");


// 📤 Request পাঠানো — email দিয়ে
exports.sendRequestController = async (req, res) => {


    try {
        const receiverId = req.body.id;
        const senderId = req.user.id;
        if (receiverId === senderId.toString()) {
            return res.status(400).json({ message: "Cannot send request to yourself" });

        }
        const existing = await ConnectionSchema.findOne({
            $or: [
                { sender: senderId, receiver: receiverId },
                { sender: receiverId, receiver: senderId }
            ]
        });
        if (existing) return res.status(400).json({ message: "Request already exists" });

        const connection = new ConnectionSchema({
            sender: senderId,
            receiver: receiverId
        });
        await connection.save();
        console.log(connection);

    } catch (error) {
        console.log(error);
    }
};




exports.getSentRequests = async (req, res) => {

    try {
        const requests = await ConnectionSchema.find({
            sender: req.user.id.toString(),
            status: "pending"
        }).populate("receiver", "name email photo username");


        res.status(200).json(requests);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};


exports.getReceivedRequests = async (req, res) => {
    try {
        const requests = await ConnectionSchema.find({
            receiver: req.user.id.toString(),
            status: "pending"
        }).populate("sender", "name email photo username");
        // console.log(requests);
        res.status(200).json(requests);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};




exports.acceptRequest = async (req, res) => {
    try {
        const { id } = req.params;

        const connection = await ConnectionSchema.findByIdAndUpdate(
            id,
            { status: "accepted" },
            { new: true }
        );

        if (!connection) return res.status(404).json({ message: "Request not found" });
        console.log(connection);
        // ✅ Chat তৈরি
        const existingChat = await chatSchema.findOne({
            participants: { $all: [connection.sender, connection.receiver] }
        });

        if (!existingChat) {
            await chatSchema.create({
                participants: [connection.sender, connection.receiver]
            });
        }
        // ✅ sender কে notify করো
        const io = getIO();
        io.to(connection.sender.toString()).emit("request_accepted");
        io.to(connection.receiver.toString()).emit("request_accepted");

        res.json({ message: "Request accepted", connection });
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: err.message });
    }
};




// Reject
exports.rejectRequest = async (req, res) => {
    try {
        const { id } = req.params;
        await ConnectionSchema.findByIdAndDelete(id);
        // ✅ sender কে notify করো
        if (connection) {
            const io = getIO();
            io.to(connection.sender.toString()).emit("request_rejected");
        }
        res.json({ message: "Request rejected" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};



exports.getConnectedUsers = async (req, res) => {

    try {
        const connections = await ConnectionSchema.find({
            $or: [
                { sender: req.user.id, status: "accepted" },
                { receiver: req.user.id, status: "accepted" }
            ]
        }).populate("sender receiver", "name email phone photo coverPhoto bio username isOnline lastSeen createdAt");



        const users = connections.map(conn => {
            const isSender = conn.sender.id.toString() === req.user.id.toString();
            return isSender ? conn.receiver : conn.sender;
        });

        res.status(200).json(users);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};




exports.getUnseenCount = async (req, res) => {
    try {
        const myId = req.user.id;


        // আমার সব chat খুঁজো
        const chats = await chatSchema.find({ participants: myId });
        // console.log(chats);

        // প্রতিটা chat এর unseen count বের করো
        const unseenCounts = await Promise.all(
            chats.map(async (chat) => {
                const count = await messageSchema.countDocuments({
                    chatId: chat._id,
                    senderId: { $ne: myId }, // আমি পাঠাইনি
                    status: "sent"
                });

                // অপর user কে বের করো
                const otherId = chat.participants.find(
                    p => p.toString() !== myId.toString()
                );

                return { userId: otherId, count };
            })
        );

        res.json(unseenCounts);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};