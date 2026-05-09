const ConnectionSchema = require("../models/connection");
const User = require("../models/userSchema");


exports.userPostController = async (req, res) => {
    try {
        const { name, email, firebaseUid, } = req.body;

        // 👉 frontend থেকে data আসব 
        let base = name.toLowerCase();

        // 2. unwanted characters remove করি
        base = base.replace(/[^a-z0-9 ]/g, "");

        // 3. spaces → underscore
        base = base.trim().replace(/\s+/g, "_");

        let username = base;

        // 4. check duplicate username
        let exists = await User.findOne({ username });

        let count = 1;

        // 5. যদি same username থাকে → number add করবো
        while (exists) {
            username = `${base}_${count}`;
            exists = await User.findOne({ username });
            count++;
        }

        const existingUser = await User.findOne({ firebaseUid });
        // 👉 check করি user আগে থেকেই আছে কিনা
        if (existingUser) {
            return res.json(existingUser);
            // 👉 থাকলে নতুন user বানাবো না
        }

        const newUser = new User({
            name,
            email,
            firebaseUid,
            username,
        });
        // 👉 নতুন user তৈরি

        const savedUser = await newUser.save();
        // 👉 database এ save

        res.json(savedUser);
        // 👉 frontend এ return
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }

}

exports.getUser = async (req, res, next) => {
    const uid = req.user.firebaseUid;
    try {
        // const { userId } = req.params;
        const user = await User.find({ firebaseUid: { $ne: uid } });
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }
        res.status(200).json(user);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}


exports.getCurrentUser = async (req, res, next) => {
    const uid = req.user.firebaseUid;
    try {
        const user = await User.findOne({ firebaseUid: uid });
    

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        res.status(200).json(user);
    } catch (error) {
        res.status(500).json({ error: error.message });

    }


}
exports.getActiveUer = async (req, res, next) => {
    const id = req.params.id;

    try {
        const user = await User.findById({ _id: id });


        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }


        res.status(200).json(user);
    } catch (error) {
        res.status(500).json({ error: error.message });

    }


}



// controller/userController.js এ এই function যোগ করুন

exports.searchUserByEmail = async (req, res, next) => {
    try {
        const { email } = req.params;

        const currentUserId = req.user.id;
        if (!email) return res.status(400).json({ message: "Email is required" });

        const user = await User.findOne({
            email: { $regex: email, $options: "i" } // partial match
        }).select("name email photo username isOnline");

        if (!user) return res.status(404).json({ message: "User not found" });

        const connection = await ConnectionSchema.findOne({
            $or: [
                { sender: currentUserId, receiver: user._id },
                { sender: user._id, receiver: currentUserId }
            ]
        });

        res.status(200).json({
            ...user.toObject(),
            connectionStatus: connection?.status || null,
            connectionSender: connection?.sender?.toString() || null
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};



exports.updateProfile = async (req, res) => {
    console.log(req.body);
  try {
    const { name, email, phone, bio, photo, coverPhoto } = req.body;
    const firebaseUid = req.user.firebaseUid; // auth middleware থেকে আসবে
    console.log(firebaseUid);

    // ─── Update object বানাও ────────────────────────────────────
    const updateData = {};

    if (name)  updateData.name  = name;
    if (email) updateData.email = email;
    if (phone) updateData.phone = phone;
    if (bio)   updateData.bio   = bio;

    if (photo?.url) {
      updateData.photo = {
        url:      photo.url,
        publicId: photo.publicId,
      };
    }

    if (coverPhoto?.url) {
      updateData.coverPhoto = {
        url:      coverPhoto.url,
        publicId: coverPhoto.publicId,
      };
    }

    // ─── DB তে update করো ───────────────────────────────────────
    const updatedUser = await User.findOneAndUpdate(
      { firebaseUid },
      { $set: updateData },
       { returnDocument: "after" }

    );

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }
    console.log(updatedUser);

    res.status(200).json({
      message: "Profile updated successfully",
      user: updatedUser,
    });

  } catch (error) {
    console.error("updateProfile error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};







