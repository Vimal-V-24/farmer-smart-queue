const mongoose = require('mongoose');

const slotSchema = new mongoose.Schema(
  {
    procurementCentre: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProcurementCentre',
      required: true,
      index: true,
    },
    date: { type: String, required: true, index: true }, // YYYY-MM-DD
    startTime: { type: String, required: true }, // HH:mm
    endTime: { type: String, required: true }, // HH:mm
    capacity: { type: Number, required: true, default: 20 },
    bookedCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

slotSchema.index({ procurementCentre: 1, date: 1, startTime: 1 }, { unique: true });

slotSchema.virtual('crowdLevel').get(function () {
  const ratio = this.capacity > 0 ? this.bookedCount / this.capacity : 0;
  if (ratio < 0.5) return 'LOW';
  if (ratio < 0.85) return 'MEDIUM';
  return 'HIGH';
});

slotSchema.set('toJSON', { virtuals: true });
slotSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Slot', slotSchema);
