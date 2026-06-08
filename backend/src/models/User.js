import bcrypt from "bcryptjs";
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    phone: { type: String, trim: true, default: "" },
    address: { type: String, trim: true, default: "" },
    otpHash: { type: String, select: false },
    otpExpiresAt: Date,
    isVerified: { type: Boolean, default: false },
    notificationSettings: {
      enabled: { type: Boolean, default: true },
      reminderTime: { type: String, default: "19:30" }
    }
  },
  { timestamps: true }
);

userSchema.pre("save", async function hashPassword(next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.publicProfile = function publicProfile() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    phone: this.phone,
    address: this.address,
    isVerified: this.isVerified,
    notificationSettings: this.notificationSettings
  };
};

export default mongoose.model("User", userSchema);
