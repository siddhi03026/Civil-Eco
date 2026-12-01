import mongoose from "mongoose";
import bcrypt from "bcrypt";

const badgeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    icon: { type: String, default: "leaf" },
    earnedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    mobile: { type: String, required: true, trim: true },
    address: { type: String, trim: true, default: "" },
    city: { type: String, required: true, trim: true, index: true },
    state: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true, default: "India" },
    areaType: { type: String, enum: ["urban", "rural"], required: true, default: "urban" },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: ["admin", "user", "citizen", "worker"], default: "user", index: true },
    isActive: { type: Boolean, default: true, index: true },
    badges: { type: [badgeSchema], default: [] },
    settings: {
      language: { type: String, enum: ["Hindi", "English"], default: "English" },
      voiceEnabled: { type: Boolean, default: true },
      notifications: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

userSchema.pre("save", async function hashPassword(next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.comparePassword = async function comparePassword(plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

const User = mongoose.model("User", userSchema);
export default User;
