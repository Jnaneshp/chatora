# Business Buddy Chat - Backend

Multi-tenant SaaS backend for automating WhatsApp customer interactions for local businesses.

## 🚀 Tech Stack

- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** Supabase (PostgreSQL)
- **Authentication:** JWT + Supabase Admin SDK
- **External API:** WhatsApp Cloud API

## 📁 Project Structure

See [STRUCTURE.md](./STRUCTURE.md) for detailed folder organization.

```
backend/
├── src/              # Application source code
├── database/         # SQL schema
├── .env.example      # Environment variables template
└── server.js         # Entry point
```

## 🛠️ Setup Instructions

### 1. Prerequisites

- Node.js v18+ installed
- Supabase project created
- WhatsApp Business App configured

### 2. Install Dependencies

```bash
npm install
```

### 3. Database Setup

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Run the entire `database/schema.sql` file
4. Verify all tables are created

### 4. Environment Configuration

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Fill in the required values:
   - Supabase URL and Service Role Key
   - JWT Secret
   - WhatsApp Access Token and Phone Number ID
   - Webhook Verify Token

### 5. Run Development Server

```bash
npm run dev
```

Server will start on `http://localhost:5000`

## 🔑 Environment Variables

See [.env.example](./.env.example) for all required environment variables.

**Critical Variables:**
- `SUPABASE_SERVICE_ROLE_KEY` - Admin access to Supabase
- `JWT_SECRET` - For signing authentication tokens
- `WHATSAPP_ACCESS_TOKEN` - WhatsApp API access
- `WEBHOOK_VERIFY_TOKEN` - WhatsApp webhook verification

## 📊 Database Schema

### Core Tables

1. **businesses** - Tenant data (business info, WhatsApp config, trial status)
2. **business_owners** - Authentication (email/password)
3. **bot_settings** - Bot messages (welcome, default, after-hours)
4. **faqs** - Keyword-based FAQ responses
5. **services** - Bookable services
6. **bookings** - Customer appointments
7. **conversations** - WhatsApp conversation threads
8. **messages** - Individual messages (incoming/outgoing)
9. **analytics_daily** - Pre-aggregated analytics data

### Multi-Tenancy

All data is scoped by `business_id`. Every API request (except auth and webhook) requires authentication and filters data by the authenticated business.

## 🔐 Authentication Flow

1. **Signup:** Create business + owner account → Return JWT
2. **Login:** Verify email/password → Return JWT
3. **Protected Routes:** JWT middleware extracts `business_id` → All queries filtered

## 📱 WhatsApp Integration

### Webhook Flow

1. WhatsApp sends message to webhook endpoint
2. Extract `phone_number_id` to identify business
3. Check if trial is active and bot is enabled
4. Process message through bot logic:
   - Check working hours
   - Match FAQ keywords
   - Send appropriate reply
5. Store conversation and message
6. Send reply via WhatsApp Cloud API

### Bot Logic (Rule-Based)

1. **Welcome Message** - First-time customer contact
2. **FAQ Matching** - Keyword search in FAQs
3. **After-Hours Message** - Outside working hours
4. **Default Reply** - No FAQ match found

## 🧪 Testing

### Manual Testing

Use tools like Postman or cURL to test API endpoints.

### WhatsApp Webhook Testing

1. Use ngrok to expose local server:
   ```bash
   ngrok http 5000
   ```
2. Configure webhook URL in Meta Developer Console
3. Send test messages to WhatsApp number

## 🚦 Trial Period

- **Default:** 14 days from business creation
- **Auto-disable:** Bot stops replying when trial expires
- **Status field:** `trial_end_date` in `businesses` table
- **Check:** Every webhook request validates trial status

## 📈 Scaling Considerations

- Database indexes on frequently queried fields
- Business lookup optimized via `whatsapp_phone_id` index
- Analytics pre-aggregation for dashboard performance
- Consider Redis caching for bot settings and FAQs

## 🔒 Security Best Practices

- ✅ Service Role Key never exposed to client
- ✅ JWT for stateless authentication
- ✅ Input validation on all endpoints
- ✅ CORS configured for frontend domain only
- ✅ Rate limiting on webhook endpoints
- ✅ Environment variables for secrets

## 📝 Development Guidelines

- Use async/await for asynchronous operations
- Implement proper error handling
- Follow RESTful API conventions
- Add JSDoc comments for functions
- Keep controllers thin, services thick

## 🐛 Common Issues

### "Cannot connect to Supabase"
- Verify `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`
- Check network connectivity

### "Webhook not receiving messages"
- Ensure webhook URL is publicly accessible (use ngrok for local)
- Verify `WEBHOOK_VERIFY_TOKEN` matches Meta configuration
- Check WhatsApp number is subscribed to webhook

### "Bot not replying"
- Check `bot_active` field in database
- Verify trial hasn't expired
- Ensure WhatsApp access token is valid

## 📚 API Documentation

API documentation will be added in Phase 2 (routes implementation).

## 🤝 Contributing

This is a custom backend for a specific SaaS application. Refer to folder structure and schema for understanding the codebase.

## 📄 License

Proprietary - Private Use Only
