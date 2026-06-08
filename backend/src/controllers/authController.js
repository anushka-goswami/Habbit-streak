import User from "../models/User.js";
import { createOtp, hashOtp, sendOtpEmail, verifyOtp } from "../services/otpService.js";
import { signToken } from "../services/tokens.js";

async function attachOtp(user) {
  const otp = createOtp();
  user.otpHash = await hashOtp(otp);
  user.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
  await user.save();
  return sendOtpEmail(user, otp);
}

export async function register(req, res, next) {
  try {
    const { name, email, password, phone, address } = req.body;
    const existing = await User.findOne({ email });

    if (existing) {
      return res.status(409).json({ message: "Email is already registered" });
    }

    const user = await User.create({ name, email, password, phone, address });
    const otpDelivery = await attachOtp(user);

    res.status(201).json({
      message: "Account created. Verify OTP to unlock the dashboard.",
      token: signToken(user),
      user: user.publicProfile(),
      devOtp: otpDelivery?.devOtp
    });
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    res.json({ token: signToken(user), user: user.publicProfile() });
  } catch (error) {
    next(error);
  }
}

export async function requestOtp(req, res, next) {
  try {
    const otpDelivery = await attachOtp(req.user);
    res.json({
      message: "OTP sent. Check email or use the development OTP shown in the app.",
      devOtp: otpDelivery?.devOtp
    });
  } catch (error) {
    next(error);
  }
}

export async function confirmOtp(req, res, next) {
  try {
    const { otp } = req.body;
    const user = await User.findById(req.user._id).select("+otpHash");

    if (!user.otpHash || !user.otpExpiresAt || user.otpExpiresAt < new Date()) {
      return res.status(400).json({ message: "OTP expired. Request a new one." });
    }

    if (!(await verifyOtp(otp, user.otpHash))) {
      return res.status(400).json({ message: "Incorrect OTP" });
    }

    user.isVerified = true;
    user.otpHash = undefined;
    user.otpExpiresAt = undefined;
    await user.save();

    res.json({ message: "OTP verified", user: user.publicProfile() });
  } catch (error) {
    next(error);
  }
}
