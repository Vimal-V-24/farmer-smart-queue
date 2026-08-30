const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { ROLES } = require('../config/constants');

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    farmerId: { type: String, unique: true, sparse: true, index: true },
    mobile: { type: String, required: true, unique: true, index: true },
    email: { type: String, trim: true, lowercase: true },
    password: { type: String, required: true, minlength: 6, select: false },
    village: { type: String },
    district: { type: String },
    state: { type: String },
    preferredLanguage: { type: String, default: 'English' },
    role: {
      type: String,
      enum: Object.values(ROLES),
      default: ROLES.FARMER,
    },
    // Staff-only
    assignedCentre: { type: mongoose.Schema.Types.ObjectId, ref: 'ProcurementCentre' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.pre('validate', function (next) {
  if (this.role === ROLES.FARMER && !this.farmerId) {
    this.farmerId = 'F' + Math.floor(100000 + Math.random() * 900000);
  }
  next();
});

module.exports = mongoose.model('User', userSchema);
