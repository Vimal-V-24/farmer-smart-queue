const mongoose = require('mongoose');
const { PROCUREMENT_STAGE } = require('../config/constants');

const procurementSchema = new mongoose.Schema(
  {
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    queueToken: { type: mongoose.Schema.Types.ObjectId, ref: 'QueueToken', required: true },
    procurementCentre: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProcurementCentre',
      required: true,
    },
    crop: { type: mongoose.Schema.Types.ObjectId, ref: 'Crop', required: true },
    declaredQuantity: { type: Number, required: true },
    verifiedQuantity: { type: Number },
    weight: { type: Number },
    qualityGrade: { type: String, enum: ['A', 'B', 'C', 'REJECTED'], default: undefined },
    stage: {
      type: String,
      enum: Object.values(PROCUREMENT_STAGE),
      default: PROCUREMENT_STAGE.REGISTERED,
    },
    stageHistory: [
      {
        stage: { type: String, enum: Object.values(PROCUREMENT_STAGE) },
        at: { type: Date, default: Date.now },
        note: String,
      },
    ],
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    remarks: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Procurement', procurementSchema);
