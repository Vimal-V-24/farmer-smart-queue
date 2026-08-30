/**
 * Unified Queue Engine
 * ---------------------------------------------------------------------------
 * This module is the heart of the system. Online (booked) tokens and Kiosk
 * (walk-in) tokens are stored in a single QueueToken collection and are
 * ranked together by this engine - there is intentionally no separate queue
 * per source type.
 *
 * ORDERING LOGIC (in priority order):
 *   1. Government/admin-defined priority (highest first)
 *   2. Effective ordering time:
 *        - ONLINE tokens that check in within their booked slot (+ grace
 *          period) are ordered by their BOOKED SLOT START TIME, not by when
 *          they physically arrived. This rewards farmers who booked ahead.
 *        - ONLINE tokens that check in LATE (after slot end + grace) lose
 *          their slot advantage and are ordered by actual check-in time,
 *          merged in with everyone else. They are not pushed to the back
 *          punitively - they simply stop jumping the queue.
 *        - KIOSK tokens are always ordered by actual check-in/join time.
 *   3. Join time as a final tiebreaker.
 *
 * ETA LOGIC:
 *   For a given token, we estimate the number of "equivalent jobs" ahead of
 *   it in its centre (weighted by each job's own service duration, not a
 *   flat count), then divide by the number of currently active counters
 *   capable of serving, to approximate parallel throughput.
 *
 *   estimatedWaitMinutes =
 *       (sum of avgDurationMinutes of all WAITING/CALLED/SERVING tokens
 *        ranked ahead of this token at the centre)
 *       / max(1, activeCounterCount)
 *
 *   A token currently SERVING contributes only its *remaining* estimated
 *   time (approximated as half its average duration if unknown).
 * ---------------------------------------------------------------------------
 */

const QueueToken = require('../models/QueueToken');
const Counter = require('../models/Counter');
const Service = require('../models/Service');
const { QUEUE_STATUS, LATE_ARRIVAL_GRACE_MINUTES, COUNTER_STATUS } = require('../config/constants');

const ACTIVE_STATUSES = [
  QUEUE_STATUS.WAITING,
  QUEUE_STATUS.CALLED,
  QUEUE_STATUS.SERVING,
  QUEUE_STATUS.CHECKED_IN,
];

/**
 * Effective ordering time used purely for sorting - does not mutate stored data.
 */
function getEffectiveOrderTime(token) {
  const graceMs = LATE_ARRIVAL_GRACE_MINUTES * 60 * 1000;

  if (token.sourceType === 'ONLINE' && token.bookedSlotStart && token.checkInTime) {
    const slotStart = new Date(token.bookedSlotStart).getTime();
    const checkIn = new Date(token.checkInTime).getTime();
    const withinGrace = checkIn <= slotStart + graceMs;
    if (withinGrace) {
      // Reward the booking: order by slot start, not arrival.
      return slotStart;
    }
    // Late arrival: loses slot privilege, ordered by actual check-in.
    return checkIn;
  }

  // Kiosk tokens, or online tokens not yet checked in: order by join time.
  return new Date(token.checkInTime || token.joinedAt).getTime();
}

/**
 * Sort a list of active QueueToken documents (plain or mongoose docs) into
 * unified serving order.
 */
function sortQueue(tokens) {
  return [...tokens].sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority; // higher priority first
    const timeA = getEffectiveOrderTime(a);
    const timeB = getEffectiveOrderTime(b);
    if (timeA !== timeB) return timeA - timeB;
    return new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime();
  });
}

/**
 * Fetch all active (not yet completed/terminal) tokens for a centre/day,
 * fully populated with service duration info, in unified queue order.
 */
async function getOrderedActiveQueue(procurementCentreId, day) {
  const tokens = await QueueToken.find({
    procurementCentre: procurementCentreId,
    day,
    status: { $in: ACTIVE_STATUSES },
  })
    .populate('service', 'avgDurationMinutes name')
    .populate('farmer', 'fullName farmerId')
    .populate('counter', 'label')
    .lean();

  return sortQueue(tokens);
}

async function getActiveCounterCount(procurementCentreId) {
  const count = await Counter.countDocuments({
    procurementCentre: procurementCentreId,
    status: COUNTER_STATUS.ACTIVE,
  });
  return count;
}

/**
 * Recompute queuePosition (equivalent jobs ahead) and estimatedWaitMinutes
 * for every active token in a centre, persist them, and return the ordered
 * list. This should be called whenever the queue changes (new token, token
 * completed, counter opened/closed, absence marked, etc).
 */
async function recalculateCentreQueue(procurementCentreId, day) {
  const ordered = await getOrderedActiveQueue(procurementCentreId, day);
  const activeCounters = await getActiveCounterCount(procurementCentreId);
  const counterDivisor = Math.max(1, activeCounters);

  let cumulativeWorkloadMinutes = 0;
  const bulkOps = [];

  ordered.forEach((token, index) => {
    const duration = token.service?.avgDurationMinutes ?? 5;

    let waitMinutes;
    if (token.status === QUEUE_STATUS.SERVING) {
      waitMinutes = 0;
    } else {
      waitMinutes = Math.round(cumulativeWorkloadMinutes / counterDivisor);
    }

    bulkOps.push({
      updateOne: {
        filter: { _id: token._id },
        update: {
          $set: {
            queuePosition: index,
            estimatedWaitMinutes: Math.max(0, waitMinutes),
          },
        },
      },
    });

    // Contribute this token's workload to everyone behind it.
    if (token.status === QUEUE_STATUS.SERVING) {
      cumulativeWorkloadMinutes += duration / 2; // assume roughly halfway done
    } else {
      cumulativeWorkloadMinutes += duration;
    }
  });

  if (bulkOps.length) {
    await QueueToken.bulkWrite(bulkOps);
  }

  return getOrderedActiveQueue(procurementCentreId, day);
}

/**
 * Compute how many *other* active tokens are ranked strictly ahead of a given
 * token id (used for "farmers ahead" display before global recalculation runs).
 */
function countAheadOf(orderedQueue, tokenId) {
  const idx = orderedQueue.findIndex((t) => String(t._id) === String(tokenId));
  return idx === -1 ? orderedQueue.length : idx;
}

function todayString(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

module.exports = {
  sortQueue,
  getOrderedActiveQueue,
  getActiveCounterCount,
  recalculateCentreQueue,
  countAheadOf,
  todayString,
  ACTIVE_STATUSES,
};
