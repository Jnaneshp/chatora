# Backend Folder Structure

```
backend/
├── src/
│   ├── config/
│   │   ├── supabase.js          # Supabase client initialization
│   │   └── whatsapp.js          # WhatsApp API configuration
│   │
│   ├── middleware/
│   │   ├── auth.js              # JWT authentication middleware
│   │   ├── errorHandler.js      # Global error handling
│   │   ├── validateRequest.js   # Request validation middleware
│   │   └── trialCheck.js        # Trial expiration check
│   │
│   ├── controllers/
│   │   ├── auth.controller.js        # Signup, login
│   │   ├── business.controller.js    # Business profile CRUD
│   │   ├── bot.controller.js         # Bot settings CRUD
│   │   ├── faq.controller.js         # FAQ CRUD
│   │   ├── service.controller.js     # Services CRUD
│   │   ├── booking.controller.js     # Bookings CRUD
│   │   ├── conversation.controller.js # Get conversations
│   │   ├── analytics.controller.js   # Analytics data
│   │   ├── subscription.controller.js # Subscription status
│   │   └── webhook.controller.js     # WhatsApp webhook handler
│   │
│   ├── services/
│   │   ├── auth.service.js           # Auth business logic
│   │   ├── business.service.js       # Business operations
│   │   ├── bot.service.js            # Bot logic & matching
│   │   ├── faq.service.js            # FAQ keyword matching
│   │   ├── booking.service.js        # Booking operations
│   │   ├── conversation.service.js   # Message storage
│   │   ├── whatsapp.service.js       # WhatsApp API calls
│   │   └── trial.service.js          # Trial period logic
│   │
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── business.routes.js
│   │   ├── bot.routes.js
│   │   ├── faq.routes.js
│   │   ├── service.routes.js
│   │   ├── booking.routes.js
│   │   ├── conversation.routes.js
│   │   ├── analytics.routes.js
│   │   ├── subscription.routes.js
│   │   ├── webhook.routes.js
│   │   └── index.js              # Route aggregator
│   │
│   ├── utils/
│   │   ├── logger.js             # Logging utility
│   │   ├── validators.js         # Input validation helpers
│   │   ├── responseHandler.js    # Standardized API responses
│   │   └── timeUtils.js          # Working hours calculation
│   │
│   └── app.js                    # Express app setup
│
├── database/
│   └── schema.sql                # Complete Supabase schema
│
├── .env.example                  # Environment variables template
├── .env                          # Actual env (gitignored)
├── .gitignore
├── package.json
├── package-lock.json
├── server.js                     # Entry point
└── README.md                     # Setup instructions
```

## File Responsibilities

### Config
- **supabase.js**: Initialize Supabase Admin SDK client
- **whatsapp.js**: WhatsApp Cloud API credentials and base URLs

### Middleware
- **auth.js**: Verify JWT tokens, attach user/business to request
- **errorHandler.js**: Catch and format errors consistently
- **validateRequest.js**: Schema validation using validators
- **trialCheck.js**: Check if business trial is active

### Controllers
- Handle HTTP request/response
- Call service layer for business logic
- Return standardized responses

### Services
- Business logic layer
- Database operations via Supabase
- External API calls (WhatsApp)

### Routes
- Define API endpoints
- Apply middleware
- Map to controllers

### Utils
- Reusable helper functions
- Logging, validation, time calculations

## Multi-Tenancy Pattern

All database queries will use Row Level Security (RLS) in Supabase or manual filtering:

```javascript
// Example: Get FAQs for authenticated business
const { data } = await supabase
  .from('faqs')
  .select('*')
  .eq('business_id', req.business.id);
```

Every request (except auth and webhook) will:
1. Authenticate via JWT
2. Extract business_id from token
3. Scope all queries to that business_id
