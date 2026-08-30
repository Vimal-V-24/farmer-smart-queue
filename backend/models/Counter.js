const mongoose = require('mongoose');
const { COUNTER_STATUS } = require('../config/constants');

const counterSchema = new mongoose.Schema(
  {
    label: { type: String, required: true }, // "Counter 1"
    procurementCentre: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProcurementCentre',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(COUNTER_STATUS),
      default: COUNTER_STATUS.ACTIVE,
    },
    servicesHandled: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Service' }],
    currentToken: { type: mongoose.Schema.Types.ObjectId, ref: 'QueueToken', default: null },
    assignedStaff: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Counter', counterSchema);
