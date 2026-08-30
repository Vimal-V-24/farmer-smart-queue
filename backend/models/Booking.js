const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    procurementCentre: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProcurementCentre',
      required: true,
    },
    crop: { type: mongoose.Schema.Types.ObjectId, ref: 'Crop', required: true },
    quantity: { type: Number, required: true },
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
    slot: { type: mongoose.Schema.Types.ObjectId, ref: 'Slot', required: true },
    bookingId: { type: String, required: true, unique: true },
    status: {
      type: String,
      enum: ['CONFIRMED', 'CHECKED_IN', 'CANCELLED', 'EXPIRED', 'COMPLETED'],
      default: 'CONFIRMED',
    },
    qrCode: { type: String }, // data URL
    checkInTime: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Booking', bookingSchema);
