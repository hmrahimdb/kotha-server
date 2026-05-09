// Firebase Admin SDK import করা হচ্ছে
// 👉 এটা দিয়ে আমরা frontend থেকে আসা Firebase token verify করবো
const admin = require("../config/firebase");
const User = require("../models/userSchema");






const authMiddleware = async (req, res, next) => {
  try {

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "No token provided" });
    }


    const token = authHeader.split(" ")[1];


    const decoded = await admin.auth().verifyIdToken(token);


    const firebaseUid = decoded.uid;

    let user = await User.findOne({ firebaseUid });


    if (!user) {
      user = await User.create({
        name: decoded.name || "No Name",
        email: decoded.email || "",
        firebaseUid: firebaseUid,
      });
    }


    req.user = {
      id: user._id,
      firebaseUid: firebaseUid,
    };


    next();

  } catch (error) {

    console.log("Auth Error:", error);


    res.status(401).json({
      message: "Unauthorized",
    });
  }
};


module.exports = authMiddleware;