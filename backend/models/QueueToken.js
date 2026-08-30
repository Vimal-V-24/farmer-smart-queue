const mongoose = require('mongoose');
const { SOURCE_TYPE, QUEUE_STATUS } = require('../config/constants');

const queueTokenSchema = new mongoose.Schema(
  {
    tokenNumber: { type: String, required: true, index: true },
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    sourceType: {
      type: String,
      enum: Object.values(SOURCE_TYPE),
      required: true,
    },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null },
    procurementCentre: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProcurementCentre',
      required: true,
      index: true,
    },
    crop: { type: mongoose.Schema.Types.ObjectId, ref: 'Crop', required: true },
    quantity: { type: Number },
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },

    bookedSlot: { type: mongoose.Schema.Types.ObjectId, ref: 'Slot', default: null },
    bookedSlotStart: { type: Date, default: null }, // denormalized for ordering math
    checkInTime: { type: Date, default: null },
    joinedAt: { type: Date, default: Date.now }, // when token entered unified queue

    priority: { type: Number, default: 0 }, // higher = served sooner (e.g. government-defined priority)
    priorityReason: { type: String },

    status: {
      type: String,
      enum: Object.values(QUEUE_STATUS),
      default: QUEUE_STATUS.WAITING,
      index: true,
    },

    counter: { type: mongoose.Schema.Types.ObjectId, ref: 'Counter', default: null },

    estimatedWaitMinutes: { type: Number, default: 0 },
    queuePosition: { type: Number, default: 0 }, // equivalent jobs ahead, recomputed live

    calledAt: { type: Date },
    servingStartedAt: { type: Date },
    completedAt: { type: Date },
    skippedAt: { type: Date },
    absentAt: { type: Date },
    cancelledAt: { type: Date },

    day: { type: String, required: true, index: true }, // YYYY-MM-DD, for daily scoping
  },
  { timestamps: true }
);

queueTokenSchema.index({ procurementCentre: 1, day: 1, status: 1 });

module.exports = mongoose.model('QueueToken', queueTokenSchema);
