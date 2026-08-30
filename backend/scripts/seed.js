/**
 * Seeds the database with realistic demo data:
 * 3 procurement centres, 6 counters, 100 farmers, 5 crops, 6 services,
 * multiple slots for today, 30 queue tokens (unified: online + kiosk),
 * matching procurement + payment records.
 *
 * Run with: npm run seed
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');

const User = require('../models/User');
const ProcurementCentre = require('../models/ProcurementCentre');
const Counter = require('../models/Counter');
const Crop = require('../models/Crop');
const Service = require('../models/Service');
const Slot = require('../models/Slot');
const QueueToken = require('../models/QueueToken');
const Procurement = require('../models/Procurement');
const Payment = require('../models/Payment');

const { SOURCE_TYPE, QUEUE_STATUS, PROCUREMENT_STAGE, PAYMENT_STATUS } = require('../config/constants');
const { recalculateCentreQueue, todayString } = require('../services/queueEngine');

const VILLAGES = ['Rampur', 'Sundarpur', 'Krishnanagar', 'Lakshmipuram', 'Devipatti', 'Anandpur'];
const DISTRICTS = ['Thanjavur', 'Erode', 'Salem', 'Madurai', 'Coimbatore'];
const STATE = 'Tamil Nadu';
const FIRST_NAMES = [
  'Ravi', 'Suresh', 'Priya', 'Karthik', 'Lakshmi', 'Muthu', 'Kavya', 'Arjun', 'Meena', 'Selvam',
  'Vijay', 'Anitha', 'Ganesh', 'Deepa', 'Manoj', 'Saroja', 'Balaji', 'Kalai', 'Prakash', 'Divya',
];
const LAST_NAMES = ['Kumar', 'Raman', 'Murugan', 'Pillai', 'Nair', 'Reddy', 'Chinnaraj', 'Velan'];

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}
function randomMobile() {
  return '9' + Math.floor(100000000 + Math.random() * 899999999).toString().slice(0, 9);
}

async function run() {
  await connectDB();
  console.log('Clearing existing data...');
  await Promise.all([
    User.deleteMany({}),
    ProcurementCentre.deleteMany({}),
    Counter.deleteMany({}),
    Crop.deleteMany({}),
    Service.deleteMany({}),
    Slot.deleteMany({}),
    QueueToken.deleteMany({}),
    Procurement.deleteMany({}),
    Payment.deleteMany({}),
  ]);

  console.log('Creating admin & staff...');
  const admin = await User.create({
    fullName: 'System Administrator',
    mobile: '9000000001',
    email: 'admin@smartqueue.gov.in',
    password: 'Admin@123',
    role: 'ADMIN',
  });

  console.log('Creating crops...');
  const crops = await Crop.insertMany([
    { name: 'Paddy', unit: 'Quintal', baseRatePerUnit: 2183 },
    { name: 'Wheat', unit: 'Quintal', baseRatePerUnit: 2275 },
    { name: 'Cotton', unit: 'Quintal', baseRatePerUnit: 7121 },
    { name: 'Maize', unit: 'Quintal', baseRatePerUnit: 2090 },
    { name: 'Sugarcane', unit: 'Tonne', baseRatePerUnit: 3150 },
  ]);

  console.log('Creating services...');
  const services = await Service.insertMany([
    { name: 'Farmer Verification', avgDurationMinutes: 3 },
    { name: 'Crop Verification', avgDurationMinutes: 5 },
    { name: 'Quality Inspection', avgDurationMinutes: 7 },
    { name: 'Weighing', avgDurationMinutes: 6 },
    { name: 'Procurement Submission', avgDurationMinutes: 8 },
    { name: 'Documentation', avgDurationMinutes: 4 },
  ]);

  console.log('Creating procurement centres...');
  const centreDefs = [
    { name: 'Procurement Centre A - Thanjavur', code: 'PCA', district: 'Thanjavur' },
    { name: 'Procurement Centre B - Erode', code: 'PCB', district: 'Erode' },
    { name: 'Procurement Centre C - Salem', code: 'PCC', district: 'Salem' },
  ];
  const centres = [];
  for (const def of centreDefs) {
    const centre = await ProcurementCentre.create({
      ...def,
      state: STATE,
      address: `${def.name}, Main Road`,
      centreCapacity: 100,
      dailyCapacity: 500,
      slotCapacity: 20,
      currentOccupancy: Math.floor(20 + Math.random() * 40),
      supportedCrops: crops.map((c) => c._id),
      supportedServices: services.map((s) => s._id),
    });
    centres.push(centre);
  }

  console.log('Creating counters (2 per centre)...');
  const counters = [];
  for (const centre of centres) {
    for (let i = 1; i <= 2; i++) {
      const counter = await Counter.create({
        label: `Counter ${i}`,
        procurementCentre: centre._id,
        servicesHandled: services.map((s) => s._id),
      });
      counters.push(counter);
    }
  }

  console.log('Creating staff (1 per centre)...');
  for (let i = 0; i < centres.length; i++) {
    await User.create({
      fullName: `Staff ${centres[i].code}`,
      mobile: `900000001${i}`,
      email: `staff.${centres[i].code.toLowerCase()}@smartqueue.gov.in`,
      password: 'Staff@123',
      role: 'STAFF',
      assignedCentre: centres[i]._id,
    });
  }

  console.log('Creating 100 farmers...');
  const farmers = [];
  const demoFarmer = await User.create({
    fullName: 'Ravi Kumar',
    farmerId: 'F100001',
    mobile: '9876543210',
    email: 'ravi.kumar@example.com',
    password: 'Farmer@123',
    village: 'Rampur',
    district: 'Thanjavur',
    state: STATE,
    preferredLanguage: 'Tamil',
    role: 'FARMER',
  });
  farmers.push(demoFarmer);

  for (let i = 0; i < 99; i++) {
    const farmer = await User.create({
      fullName: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
      mobile: randomMobile(),
      password: 'Farmer@123',
      village: pick(VILLAGES),
      district: pick(DISTRICTS),
      state: STATE,
      preferredLanguage: pick(['Tamil', 'English', 'Hindi']),
      role: 'FARMER',
    });
    farmers.push(farmer);
  }

  console.log('Creating slots for today across all centres...');
  const day = todayString();
  const slotWindows = [
    ['09:00', '10:00'],
    ['10:00', '11:00'],
    ['11:00', '12:00'],
    ['13:00', '14:00'],
    ['14:00', '15:00'],
  ];
  const slotsByCentre = {};
  for (const centre of centres) {
    slotsByCentre[centre._id] = [];
    for (const [start, end] of slotWindows) {
      const bookedCount = Math.floor(Math.random() * 20);
      const slot = await Slot.create({
        procurementCentre: centre._id,
        date: day,
        startTime: start,
        endTime: end,
        capacity: 20,
        bookedCount,
      });
      slotsByCentre[centre._id].push(slot);
    }
  }

  console.log('Creating 30 unified queue tokens (online + kiosk)...');
  let farmerIdx = 1;
  for (const centre of centres) {
    const centreSlots = slotsByCentre[centre._id];
    for (let i = 0; i < 10; i++) {
      const farmer = farmers[farmerIdx % farmers.length];
      farmerIdx++;
      const crop = pick(crops);
      const service = pick(services);
      const isOnline = Math.random() > 0.4;
      const now = new Date();
      const minutesAgo = Math.floor(Math.random() * 90);
      const joinedAt = new Date(now.getTime() - minutesAgo * 60000);

      const tokenNumber = 'F' + (101 + i + centres.indexOf(centre) * 10);

      let statusPool = [
        QUEUE_STATUS.WAITING,
        QUEUE_STATUS.WAITING,
        QUEUE_STATUS.WAITING,
        QUEUE_STATUS.SERVING,
        QUEUE_STATUS.COMPLETED,
      ];
      const status = pick(statusPool);

      const slot = isOnline ? pick(centreSlots) : null;
      const slotStart = slot
        ? new Date(`${day}T${slot.startTime}:00`)
        : null;

      const token = await QueueToken.create({
        tokenNumber,
        farmer: farmer._id,
        sourceType: isOnline ? SOURCE_TYPE.ONLINE : SOURCE_TYPE.KIOSK,
        procurementCentre: centre._id,
        crop: crop._id,
        quantity: Math.floor(5 + Math.random() * 45),
        service: service._id,
        bookedSlot: slot ? slot._id : null,
        bookedSlotStart: slotStart,
        checkInTime: joinedAt,
        joinedAt,
        status,
        day,
      });

      const stageMap = {
        [QUEUE_STATUS.WAITING]: PROCUREMENT_STAGE.ARRIVED,
        [QUEUE_STATUS.SERVING]: PROCUREMENT_STAGE.VERIFICATION,
        [QUEUE_STATUS.COMPLETED]: PROCUREMENT_STAGE.PROCUREMENT_COMPLETED,
      };
      const stage = stageMap[status] || PROCUREMENT_STAGE.ARRIVED;

      const procurement = await Procurement.create({
        farmer: farmer._id,
        queueToken: token._id,
        procurementCentre: centre._id,
        crop: crop._id,
        declaredQuantity: token.quantity,
        verifiedQuantity: status === QUEUE_STATUS.COMPLETED ? token.quantity : undefined,
        weight: status === QUEUE_STATUS.COMPLETED ? token.quantity * 0.98 : undefined,
        qualityGrade: status === QUEUE_STATUS.COMPLETED ? pick(['A', 'B']) : undefined,
        stage,
        stageHistory: [{ stage: PROCUREMENT_STAGE.REGISTERED }, { stage }],
      });

      if (status === QUEUE_STATUS.COMPLETED) {
        const rate = crop.baseRatePerUnit;
        await Payment.create({
          farmer: farmer._id,
          procurement: procurement._id,
          crop: crop._id,
          quantity: token.quantity,
          rate,
          totalAmount: Math.round(token.quantity * rate),
          paymentStatus: pick([PAYMENT_STATUS.PENDING, PAYMENT_STATUS.PROCESSING, PAYMENT_STATUS.PAID]),
          paidAt: Math.random() > 0.5 ? new Date() : undefined,
        });
      }
    }
    await recalculateCentreQueue(centre._id, day);
  }

  console.log('\nSeed complete!\n');
  console.log('--- Sample Login Credentials ---');
  console.log('Admin      -> mobile/Farmer ID: 9000000001   password: Admin@123');
  console.log('Staff (A)  -> mobile: 9000000010              password: Staff@123');
  console.log('Farmer     -> Farmer ID: F100001 (or mobile 9876543210)  password: Farmer@123');
  console.log('---------------------------------\n');

  await mongoose.connection.close();
  process.exit(0);
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
