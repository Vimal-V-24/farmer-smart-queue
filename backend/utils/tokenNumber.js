const QueueToken = require('../models/QueueToken');

/**
 * Generates the next sequential token number for a centre on a given day,
 * e.g. F101, F102... Prefix "F" stands for Farmer.
 */
async function generateTokenNumber(procurementCentreId, day) {
  const count = await QueueToken.countDocuments({ procurementCentre: procurementCentreId, day });
  const seq = 101 + count;
  return `F${seq}`;
}

module.exports = { generateTokenNumber };
