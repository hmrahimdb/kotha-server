const express = require('express');
const cors = require("cors");
const { default: mongoose } = require('mongoose');
const connectDB = require('./config/database');
const router = require('./routes/router');
require("dotenv").config()
const http = require("http");
const { Server } = require("socket.io");
const { initSocket } = require('./socket');

const app = express()
const PORT = process.env.PORT || 5000





app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/api", router)


const server = http.createServer(app);
initSocket(server); // Socket.io server initialization







app.get("/", (req, res) => res.json({ message: 'Portfolio Backend API (MVC) is running!' }))

connectDB()

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
