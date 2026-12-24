const User = require("../model/user");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const sendEmail = require("../utils/send_email");

const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

const hashOtp = (otp) => crypto.createHash("sha256").update(otp).digest("hex");

const registerUser = async (req, res) => {
    const { name, password } = req.body;
    const email = req.body.email?.trim().toLowerCase();
    const role = req.body.role === "seller" ? "seller" : "user";

    if (!name || !email || !password) {
        return res.status(400).json({ message: "Name, email, and password are required" });
    }

    try {
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: "User already exists" });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        const otp = crypto.randomInt(100000, 1000000).toString();
        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            role,
            verificationOtpHash: hashOtp(otp),
            verificationOtpExpires: new Date(Date.now() + 10 * 60 * 1000)
        });

        try {
            const sent = await sendEmail(
                email,
                "Verify your email address",
                `Welcome to our website! Your verification code is ${otp}. It expires in 10 minutes.`
            );
            if (!sent) throw new Error("Unable to send verification email");
        } catch (emailError) {
            await User.deleteOne({ _id: user._id });
            throw emailError;
        }

        return res.status(201).json({
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            verified: false,
            message: "Verification code sent. Verify your email before logging in."
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

const resendVerificationOtp = async (req, res) => {
    const email = req.body.email?.trim().toLowerCase();
    if (!email) {
        return res.status(400).json({ message: "Email is required" });
    }

    try {
        const user = await User.findOne({ email }).select("+verificationOtpHash +verificationOtpExpires");
        if (!user || user.verified) {
            return res.status(400).json({ message: "No unverified account found for this email" });
        }

        const otp = crypto.randomInt(100000, 1000000).toString();
        const previousHash = user.verificationOtpHash;
        const previousExpiry = user.verificationOtpExpires;
        user.verificationOtpHash = hashOtp(otp);
        user.verificationOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
        await user.save();

        const sent = await sendEmail(
            email,
            "Your new email verification code",
            `Your verification code is ${otp}. It expires in 10 minutes.`
        );
        if (!sent) {
            user.verificationOtpHash = previousHash;
            user.verificationOtpExpires = previousExpiry;
            await user.save();
            return res.status(500).json({ message: "Unable to send verification email. Please try again." });
        }

        return res.status(200).json({ message: "A new verification code has been sent" });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Server error" });
    }
};

const verifyEmail = async (req, res) => {
    const email = req.body.email?.trim().toLowerCase();
    const otp = String(req.body.otp ?? "").trim();

    if (!email || !/^\d{6}$/.test(otp)) {
        return res.status(400).json({ message: "A valid email and 6-digit OTP are required" });
    }

    try {
        const user = await User.findOne({ email })
            .select("+verificationOtpHash +verificationOtpExpires");

        if (!user) {
            return res.status(400).json({ message: "Invalid email or OTP" });
        }
        if (user.verified) {
            return res.status(400).json({ message: "Email is already verified" });
        }
        if (!user.verificationOtpExpires || user.verificationOtpExpires < new Date()) {
            return res.status(400).json({ message: "OTP expired. Please register again or request a new code." });
        }

        const suppliedHash = Buffer.from(hashOtp(otp), "hex");
        const savedHash = Buffer.from(user.verificationOtpHash || "", "hex");
        if (suppliedHash.length !== savedHash.length || !crypto.timingSafeEqual(suppliedHash, savedHash)) {
            return res.status(400).json({ message: "Invalid email or OTP" });
        }

        user.verified = true;
        user.verificationOtpHash = undefined;
        user.verificationOtpExpires = undefined;
        await user.save();

        return res.status(200).json({ message: "Email verified successfully. You can now log in." });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Server error" });
    }
};

const loginUser = async (req, res) => {
    const email = req.body.email?.trim().toLowerCase();
    const { password } = req.body;

    try {
        const user = await User.findOne({ email });
        if (user && await bcrypt.compare(password, user.password)) {
            if (!user.verified) {
                return res.status(403).json({ message: "Please verify your email before logging in" });
            }
            return res.json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                token: generateToken(user._id)
            });
        }

        res.status(400).json({ message: "Invalid email or password" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

const getUsers = async (req, res) => {
    try {
        const users = await User.find({}).select("-password");
        res.json(users);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

const becomeSeller = async (req, res) => {
    try {
        if (req.user.role === 'admin') {
            return res.status(400).json({ message: 'Admin accounts cannot be converted to seller accounts' });
        }
        req.user.role = 'seller';
        await req.user.save();
        return res.status(200).json({ message: 'Seller account enabled', role: req.user.role });
    } catch (error) {
        return res.status(500).json({ message: 'Unable to enable seller account' });
    }
};

module.exports = { registerUser, verifyEmail, resendVerificationOtp, loginUser, getUsers, becomeSeller };
