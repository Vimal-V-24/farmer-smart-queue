const mongoose = require('mongoose');

// Daily rollup snapshot per centre, used to power admin analytics/reports without
// re-aggregating the full QueueToken collection every request.
const queueAnalyticsSchema = new mongoose.Schema(
  {
    procurementCentre: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProcurementCentre',
      required: true,
      index: true,
    },
    day: { type: String, required: true, index: true }, // YYYY-MM-DD
    totalTokens: { type: Number, default: 0 },
    onlineTokens: { type: Number, default: 0 },
    kioskTokens: { type: Number, default: 0 },
    completedTokens: { type: Number, default: 0 },
    absentTokens: { type: Number, default: 0 },
    cancelledTokens: { type: Number, default: 0 },
    avgWaitMinutes: { type: Number, default: 0 },
    peakOccupancy: { type: Number, default: 0 },
  },
  { timestamps: true }
);

queueAnalyticsSchema.index({ procurementCentre: 1, day: 1 }, { unique: true });

module.exports = mongoose.model('QueueAnalytics', queueAnalyticsSchema);
