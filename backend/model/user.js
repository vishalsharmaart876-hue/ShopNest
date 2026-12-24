const mongoose = require("mongoose");
const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true
    },
    role: {
        type:String,
        enum: ["user", "seller", "admin"],
        default: "user"
    },
    verified:{
        type : Boolean,
        default: false
    },
    verificationOtpHash: { type: String, select: false },
    verificationOtpExpires: { type: Date, select: false }
},
{timestamps : true});

// create a model
const User = mongoose.model("User", userSchema);

// export
module.exports = User;
