const mongoose = require('mongoose');

const procurementCentreSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true },
    address: { type: String },
    district: { type: String },
    state: { type: String },
    operatingHours: {
      start: { type: String, default: '09:00' }, // HH:mm
      end: { type: String, default: '18:00' },
    },
    centreCapacity: { type: Number, default: 100 }, // concurrent occupancy limit
    dailyCapacity: { type: Number, default: 500 },
    slotCapacity: { type: Number, default: 20 }, // per slot
    slotDurationMinutes: { type: Number, default: 60 },
    currentOccupancy: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    supportedCrops: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Crop' }],
    supportedServices: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Service' }],
  },
  { timestamps: true }
);

module.exports = mongoose.model('ProcurementCentre', procurementCentreSchema);
