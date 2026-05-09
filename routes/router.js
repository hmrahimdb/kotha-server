const { createChatPostController, getMessages, markSeenController, deleteMessageController } = require("../controller/chatController");
const { sendRequestController, getSentRequests, getReceivedRequests, acceptRequest, rejectRequest, getConnectedUsers, getUnseenCount } = require("../controller/conectionController");
const { userPostController, getUser, getCurrentUser, getActiveUer, searchUserByEmail, updateProfile, } = require("../controller/userController");
const authMiddleware = require("../middleware/authMiddleware");

const router = require("express").Router();

router.post("/user", userPostController);
router.get("/user", authMiddleware, getUser);
router.post("/create-chat", authMiddleware, createChatPostController);
router.get("/get-message/:id", authMiddleware, getMessages);
router.get("/get-current-user", authMiddleware, getCurrentUser);
router.get("/get-active-user/:id", authMiddleware, getActiveUer);
router.patch("/mark-seen/:chatId", authMiddleware, markSeenController);


router.get("/search-user/:email", authMiddleware, searchUserByEmail)
router.post("/send-request", authMiddleware, sendRequestController)
router.get("/get-sent-requests", authMiddleware, getSentRequests)
router.get("/get-received-requests", authMiddleware, getReceivedRequests)
router.patch("/accept-request/:id", authMiddleware, acceptRequest);
router.delete("/reject-request/:id", authMiddleware, rejectRequest);
router.get("/get-connected-users", authMiddleware, getConnectedUsers);
router.get("/get-unseen-count", authMiddleware, getUnseenCount);
router.delete("/delete-for-me/:messageId", authMiddleware, deleteMessageController);

router.patch("/update-profile", authMiddleware, updateProfile);













module.exports = router;