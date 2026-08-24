/**
 * Seed script for EventPulse.
 *
 * Wipes the database and inserts fresh sample data:
 * users (admin + attendees), categories, events, registrations
 * and a few announcements.
 *
 * Run with:  npm run seed
 *
 * All accounts are fake demo identities.
 */
require('dotenv').config();

const { connectDB } = require('./src/config/db');
const User = require('./src/models/User');
const Category = require('./src/models/Category');
const Event = require('./src/models/Event');
const Registration = require('./src/models/Registration');
const Message = require('./src/models/Message');
const { users, categories, buildEvents } = require('./src/db/seedData');

async function seed() {
  await connectDB();
  console.log('Clearing old data...');

  // Order matters: registrations/messages reference events, which reference users/categories
  await Promise.all([
    Registration.deleteMany({}),
    Message.deleteMany({}),
    Event.deleteMany({}),
    Category.deleteMany({}),
    User.deleteMany({}),
  ]);

  console.log('Inserting users...');
  // create() runs one by one so the password hashing hook executes
  const createdUsers = {};
  for (const userData of users) {
    const user = await User.create(userData);
    createdUsers[userData.email] = user;
  }
  const admin = createdUsers['admin@eventpulse.com'];

  console.log('Inserting categories...');
  const createdCategories = {};
  for (const categoryData of categories) {
    const category = await Category.create(categoryData);
    createdCategories[categoryData.name] = category;
  }

  console.log('Inserting events...');
  const categoryIds = {
    Technology: createdCategories['Technology']._id,
    Music: createdCategories['Music']._id,
    Sports: createdCategories['Sports']._id,
    Art: createdCategories['Art']._id,
  };
  const createdEvents = await Event.insertMany(buildEvents(categoryIds, admin._id));
  const workshop = createdEvents.find((e) => e.title === 'Node.js Backend Workshop');
  const summit = createdEvents.find((e) => e.title === 'Cairo Tech Summit 2026');
  const pitchNight = createdEvents.find((e) => e.title === 'Startup Pitch Night');

  console.log('Inserting registrations...');
  const sara = createdUsers['sara@example.com'];
  const omar = createdUsers['omar@example.com'];
  const lina = createdUsers['lina@example.com'];
  const youssef = createdUsers['youssef@example.com'];

  await Registration.create([
    { event: summit._id, attendee: sara._id },
    { event: summit._id, attendee: omar._id },
    { event: pitchNight._id, attendee: lina._id },
    // The workshop has capacity 2 -> these two fill it completely,
    // so you can demo the "event is full" rejection easily.
    { event: workshop._id, attendee: omar._id },
    { event: workshop._id, attendee: sara._id },
  ]);

  console.log('Inserting announcements...');
  await Message.create([
    {
      event: summit._id,
      sender: admin._id,
      text: 'Welcome to Cairo Tech Summit! Doors open at 9:00 AM.',
    },
    {
      event: summit._id,
      sender: admin._id,
      text: 'The AI talk moved to Hall B. Please check the updated schedule.',
    },
    {
      event: workshop._id,
      sender: admin._id,
      text: 'Please install Node.js 20+ before the workshop starts.',
    },
  ]);

  console.log('\n================ SEED SUMMARY ================');
  console.log(`Users:         ${await User.countDocuments()}`);
  console.log(`Categories:    ${await Category.countDocuments()}`);
  console.log(`Events:        ${await Event.countDocuments()}`);
  console.log(`Registrations: ${await Registration.countDocuments()}`);
  console.log(`Messages:      ${await Message.countDocuments()}`);
  console.log('\nDemo login accounts (sample data only):');
  console.log('  Admin:    admin@eventpulse.com / Password123');
  console.log('  Attendee: sara@example.com   / Password123');
  console.log('  Attendee: omar@example.com   / Password123');
  console.log('=============================================\n');
}

seed()
  .then(async () => {
    await require('mongoose').disconnect();
    console.log('Seed finished successfully.');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Seed failed:', error.message);
    process.exit(1);
  });
