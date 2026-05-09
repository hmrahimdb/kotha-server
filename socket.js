const User = require('./models/userSchema');

let io;

const initSocket = (server) => {
    const { Server } = require('socket.io');
    io = new Server(server, {
        cors: {
            origin: "*",
            methods: ["GET", "POST"]
        }
    });

    io.on('connection', async (socket) => {
        const userId = socket.handshake.auth.userId;
        console.log('User connected:', socket.id, '| userId:', userId);

        require('./controller/socketController')(io, socket);

        // ✅ Connect হলে isOnline: true
        if (userId) {
            await User.findByIdAndUpdate(userId, { isOnline: true });
              socket.join(userId.toString());
            socket.broadcast.emit("user_online", userId);
            console.log(`User ${userId} is now ONLINE`);
        }

        socket.on('join_room', (chatId) => {
            socket.join(chatId);
            console.log(`Socket ${socket.id} joined room: ${chatId}`);
        });

        // ✅ একটাই disconnect handler
        socket.on('disconnect', async () => {
            console.log('User disconnected:', socket.id);
            if (userId) {
                await User.findByIdAndUpdate(userId, { isOnline: false, lastSeen: Date.now() });
                 socket.broadcast.emit("user_offline", userId);
                console.log(`User ${userId} is now OFFLINE`);
            }
        });
    });

    return io;
};

const getIO = () => {
    if (!io) throw new Error('Socket.io not initialized');
    return io;
};

module.exports = { initSocket, getIO };