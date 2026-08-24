/**
 * Swagger / OpenAPI documentation for EventPulse.
 *
 * Served at /api-docs by swagger-ui-express (see src/app.js).
 * Every protected endpoint accepts "Bearer <token>" via the
 * Authorize button in the UI.
 */
const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'EventPulse API',
    version: '1.0.0',
    description:
      'Event management backend: users register and sign up for events, ' +
      'admins manage events and send real-time announcements to attendees.',
  },
  servers: [
    { url: 'http://localhost:5000', description: 'Local development' },
  ],
  tags: [
    { name: 'Auth', description: 'Register and login' },
    { name: 'Events', description: 'Browse, filter and manage events' },
    { name: 'Registrations', description: 'Register for events' },
    { name: 'Announcements', description: 'Real-time event announcements' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Paste the JWT returned by /api/auth/login',
      },
    },
    schemas: {
      RegisterInput: {
        type: 'object',
        required: ['name', 'email', 'password'],
        properties: {
          name: { type: 'string', example: 'Sara Hassan' },
          email: { type: 'string', format: 'email', example: 'sara@example.com' },
          password: { type: 'string', minLength: 6, example: 'Password123' },
        },
      },
      LoginInput: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', example: 'admin@eventpulse.com' },
          password: { type: 'string', example: 'Password123' },
        },
      },
      EventInput: {
        type: 'object',
        required: ['title', 'description', 'category', 'date', 'city', 'venue', 'capacity'],
        properties: {
          title: { type: 'string', example: 'Cairo Tech Summit' },
          description: { type: 'string', example: 'A full-day tech conference.' },
          category: { type: 'string', description: 'Category ObjectId', example: '665f1b3b0000000000000001' },
          date: { type: 'string', format: 'date-time', example: '2026-12-01T18:00:00.000Z' },
          city: { type: 'string', example: 'Cairo' },
          venue: { type: 'string', example: 'Egypt International Exhibition Center' },
          capacity: { type: 'integer', minimum: 1, example: 300 },
        },
      },
      EventUpdateInput: {
        type: 'object',
        description: 'Only the fields you want to update.',
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
          category: { type: 'string', description: 'Category ObjectId' },
          date: { type: 'string', format: 'date-time' },
          city: { type: 'string' },
          venue: { type: 'string' },
          capacity: { type: 'integer', minimum: 1 },
        },
      },
      RegistrationInput: {
        type: 'object',
        required: ['eventId'],
        properties: {
          eventId: { type: 'string', description: 'Event ObjectId' },
        },
      },
      AnnouncementInput: {
        type: 'object',
        required: ['eventId', 'text'],
        properties: {
          eventId: { type: 'string', description: 'Event ObjectId' },
          text: { type: 'string', example: 'Doors open at 9:00 AM.' },
        },
      },
      Error: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string' },
        },
      },
      ValidationError: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string', example: 'Validation failed' },
          errors: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                field: { type: 'string', example: 'email' },
                message: { type: 'string', example: 'Please provide a valid email address' },
              },
            },
          },
        },
      },
    },
  },
  security: [{ bearerAuth: [] }],
};

// small helpers keep the path definitions below short
const jsonBody = (schemaRef) => ({
  required: true,
  content: { 'application/json': { schema: { $ref: `#/components/schemas/${schemaRef}` } } },
});
const okJson = () => ({
  'application/json': {
    schema: { type: 'object', properties: { success: { type: 'boolean', example: true } } },
  },
});
const err = (description, ref) => ({
  description,
  content: { 'application/json': { schema: { $ref: `#/components/schemas/${ref || 'Error'}` } } },
});

const paths = {
  '/health': {
    get: {
      tags: ['Auth'],
      summary: 'Health check',
      security: [],
      responses: { 200: { description: 'Server is healthy', content: okJson() } },
    },
  },

  // ----------------------------------------------------------------- auth
  '/api/auth/register': {
    post: {
      tags: ['Auth'],
      summary: 'Create a new attendee account',
      security: [],
      requestBody: jsonBody('RegisterInput'),
      responses: {
        201: { description: 'Account created, JWT returned' },
        409: err('Email already registered'),
        422: err('Validation failed', 'ValidationError'),
      },
    },
  },
  '/api/auth/login': {
    post: {
      tags: ['Auth'],
      summary: 'Login with email + password',
      security: [],
      requestBody: jsonBody('LoginInput'),
      responses: {
        200: { description: 'Logged in, JWT returned' },
        401: err('Invalid email or password'),
        422: err('Validation failed', 'ValidationError'),
      },
    },
  },

  // --------------------------------------------------------------- events
  '/api/events': {
    get: {
      tags: ['Events'],
      summary: 'List events (public)',
      description:
        'Filtering, search, sorting and pagination can all be combined.<br/>' +
        'Filters: <code>category</code> (name or id), <code>city</code>, ' +
        '<code>startDate</code>, <code>endDate</code>.<br/>' +
        'Search: <code>search</code> (case-insensitive, matches title AND description).<br/>' +
        'Sort: <code>sortBy=date|registrations</code> with <code>order=asc|desc</code>.<br/>' +
        'Paging: <code>page</code>, <code>limit</code>.',
      security: [],
      parameters: [
        { name: 'category', in: 'query', schema: { type: 'string' }, example: 'Music' },
        { name: 'city', in: 'query', schema: { type: 'string' }, example: 'Cairo' },
        { name: 'startDate', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'endDate', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'search', in: 'query', schema: { type: 'string' }, example: 'jazz' },
        { name: 'sortBy', in: 'query', schema: { type: 'string', enum: ['date', 'registrations'] } },
        { name: 'order', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'] } },
        { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
        { name: 'limit', in: 'query', schema: { type: 'integer', default: 10, maximum: 100 } },
      ],
      responses: {
        200: {
          description: 'Paginated list of events',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  total: { type: 'integer' },
                  page: { type: 'integer' },
                  limit: { type: 'integer' },
                  totalPages: { type: 'integer' },
                  data: { type: 'array', items: { type: 'object' } },
                },
              },
            },
          },
        },
      },
    },
    post: {
      tags: ['Events'],
      summary: 'Create an event (admin only)',
      requestBody: jsonBody('EventInput'),
      responses: {
        201: { description: 'Event created' },
        401: err('Authentication required'),
        403: err('Admin role required'),
        422: err('Validation failed', 'ValidationError'),
      },
    },
  },
  '/api/events/{id}': {
    parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
    get: {
      tags: ['Events'],
      summary: 'Get one event with details (public)',
      security: [],
      responses: {
        200: { description: 'Event found' },
        400: err('Invalid id'),
        404: err('Event not found'),
      },
    },
    patch: {
      tags: ['Events'],
      summary: 'Update an event (admin only)',
      requestBody: jsonBody('EventUpdateInput'),
      responses: {
        200: { description: 'Event updated' },
        404: err('Event not found'),
        422: err('Invalid id or values', 'ValidationError'),
      },
    },
    delete: {
      tags: ['Events'],
      summary: 'Delete an event (admin only)',
      responses: {
        200: { description: 'Event deleted (registrations and announcements are removed too)' },
        404: err('Event not found'),
      },
    },
  },

  // -------------------------------------------------------- registrations
  '/api/registrations': {
    post: {
      tags: ['Registrations'],
      summary: 'Register the logged-in user for an event',
      requestBody: jsonBody('RegistrationInput'),
      responses: {
        201: { description: 'Registered successfully' },
        404: err('Event not found'),
        409: err('Already registered OR event is full'),
        422: err('Invalid eventId', 'ValidationError'),
      },
    },
  },
  '/api/registrations/my': {
    get: {
      tags: ['Registrations'],
      summary: 'List MY registrations with event details',
      responses: { 200: { description: 'Array of registrations for the current user' }, 401: err('Authentication required') },
    },
  },
  '/api/registrations/{id}': {
    delete: {
      tags: ['Registrations'],
      summary: 'Cancel my registration',
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Registration cancelled' },
        403: err('Not your registration'),
        404: err('Registration not found'),
      },
    },
  },

  // -------------------------------------------------------- announcements
  '/api/announcements': {
    post: {
      tags: ['Announcements'],
      summary: 'Send a real-time announcement to an event (admin only)',
      description:
        'Saves the announcement (Message model) and broadcasts it over Socket.io ' +
        'to everyone who joined that event room ("join-event").',
      requestBody: jsonBody('AnnouncementInput'),
      responses: {
        201: { description: 'Announcement saved and broadcast' },
        403: err('Admin role required'),
        404: err('Event not found'),
        422: err('Validation failed', 'ValidationError'),
      },
    },
  },
  '/api/announcements/{eventId}': {
    get: {
      tags: ['Announcements'],
      summary: 'Announcement history for one event (public)',
      description: 'Sorted oldest -> newest, sender information included.',
      security: [],
      parameters: [{ name: 'eventId', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Array of past announcements' },
        422: err('Invalid eventId', 'ValidationError'),
      },
    },
  },
};

module.exports = { ...swaggerDefinition, paths };
