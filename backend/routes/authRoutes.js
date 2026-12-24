const express = require("express");
const router = express.Router();

// path define 
const { registerUser, verifyEmail, resendVerificationOtp, loginUser, getUsers, becomeSeller } = require("../controller/authController");
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/adminMiddleware');
// register,login,logout controller
router.post("/register",registerUser);
router.post("/verify-email", verifyEmail);
router.post("/resend-verification-otp", resendVerificationOtp);
router.post("/login",loginUser);
router.post("/become-seller", protect, becomeSeller);

// protect and admin ek middlewares hh to isko middleware folder m likhna hh 
router.get("/user", protect ,admin, getUsers);


module.exports = router;
