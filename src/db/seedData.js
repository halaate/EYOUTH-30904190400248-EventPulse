/**
 * Sample data for the EventPulse database.
 *
 * All identities here are FAKE sample accounts for demo purposes only.
 *
 * Dates are generated relative to "now" so the seed always produces
 * upcoming events no matter when it is run.
 */

const day = 24 * 60 * 60 * 1000; // one day in milliseconds
const daysFromNow = (days) => new Date(Date.now() + days * day);

// ---------------------------------------------------------------------------
// Users (password is the plain text - the User model hashes it automatically)
// ---------------------------------------------------------------------------
const users = [
  { name: 'EventPulse Admin', email: 'admin@eventpulse.com', password: 'Password123', role: 'admin' },
  { name: 'Sara Hassan', email: 'sara@example.com', password: 'Password123', role: 'attendee' },
  { name: 'Omar Khaled', email: 'omar@example.com', password: 'Password123', role: 'attendee' },
  { name: 'Lina Adel', email: 'lina@example.com', password: 'Password123', role: 'attendee' },
  { name: 'Youssef Tarek', email: 'youssef@example.com', password: 'Password123', role: 'attendee' },
];

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------
const categories = [
  { name: 'Technology', description: 'Conferences, workshops and hackathons.' },
  { name: 'Music', description: 'Concerts and live music events.' },
  { name: 'Sports', description: 'Tournaments, runs and matches.' },
  { name: 'Art', description: 'Exhibitions and creative workshops.' },
];

// Events are built AFTER seeding users/categories, because they need real ids.
function buildEvents(categoryIds, adminId) {
  return [
    {
      title: 'Cairo Tech Summit 2026',
      description:
        'A full-day conference about web development, cloud and AI with local and international speakers.',
      category: categoryIds['Technology'],
      date: daysFromNow(14),
      city: 'Cairo',
      venue: 'Egypt International Exhibition Center',
      capacity: 300,
      organizer: adminId,
    },
    {
      title: 'Node.js Backend Workshop',
      description:
        'Hands-on workshop covering Express, MongoDB and JWT authentication. Bring your own laptop.',
      category: categoryIds['Technology'],
      date: daysFromNow(7),
      city: 'Giza',
      venue: 'Smart Village, Building B15',
      capacity: 2,
      organizer: adminId,
    },
    {
      title: 'Alexandria Summer Music Festival',
      description: 'Open-air festival with local bands performing by the sea for three nights.',
      category: categoryIds['Music'],
      date: daysFromNow(30),
      city: 'Alexandria',
      venue: 'Montaza Palace Gardens',
      capacity: 500,
      organizer: adminId,
    },
    {
      title: 'City Marathon 10K',
      description: 'Annual 10 km charity run through the streets of Cairo. Medals for all finishers.',
      category: categoryIds['Sports'],
      date: daysFromNow(45),
      city: 'Cairo',
      venue: 'Starting line: Tahrir Square',
      capacity: 1000,
      organizer: adminId,
    },
    {
      title: 'Modern Art Exhibition',
      description: 'A curated exhibition of paintings and sculptures from young Egyptian artists.',
      category: categoryIds['Art'],
      date: daysFromNow(21),
      city: 'Zamalek',
      venue: 'Gezira Art Center',
      capacity: 120,
      organizer: adminId,
    },
    {
      title: 'Startup Pitch Night',
      description: 'Ten startups pitch their ideas to a panel of investors. Networking session after.',
      category: categoryIds['Technology'],
      date: daysFromNow(10),
      city: 'Cairo',
      venue: 'The GrEEK Campus',
      capacity: 150,
      organizer: adminId,
    },
    {
      title: 'Jazz Evening at the Opera',
      description: 'An intimate jazz quartet performance in the small hall of the opera house.',
      category: categoryIds['Music'],
      date: daysFromNow(18),
      city: 'Giza',
      venue: 'Cairo Opera House, Small Hall',
      capacity: 80,
      organizer: adminId,
    },
    {
      title: 'Football Friendly: Students vs Teachers',
      description: 'Charity football match between students and teachers. All proceeds go to charity.',
      category: categoryIds['Sports'],
      date: daysFromNow(5),
      city: 'Alexandria',
      venue: 'Borg El Arab Stadium Training Ground',
      capacity: 200,
      organizer: adminId,
    },
  ];
}

module.exports = { users, categories, buildEvents };
