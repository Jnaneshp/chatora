-- ============================================
-- Business Buddy Chat - Supabase PostgreSQL Schema
-- Multi-tenant SaaS for WhatsApp Automation
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- BUSINESSES TABLE (Tenants)
-- ============================================
CREATE TABLE businesses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Business Information
    business_name VARCHAR(255) NOT NULL,
    business_type VARCHAR(100), -- salon, clinic, restaurant, etc.
    
    -- WhatsApp Configuration
    whatsapp_phone_id VARCHAR(255) UNIQUE NOT NULL, -- WhatsApp Phone Number ID
    whatsapp_access_token TEXT, -- Encrypted token storage (optional, can use env)
    
    -- Working Hours
    working_hours_start TIME, -- e.g., '09:00:00'
    working_hours_end TIME,   -- e.g., '18:00:00'
    working_days JSONB,       -- e.g., ["mon", "tue", "wed", "thu", "fri"]
    timezone VARCHAR(100) DEFAULT 'UTC',
    
    -- Trial & Subscription
    trial_start_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    trial_end_date TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '14 days'),
    subscription_status VARCHAR(50) DEFAULT 'trial', -- trial, active, expired, cancelled
    subscription_plan VARCHAR(50), -- starter, professional
    
    -- Bot Status
    bot_active BOOLEAN DEFAULT true, -- Auto-disable when trial expires
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for WhatsApp webhook lookup (identify business by phone_number_id)
CREATE INDEX idx_businesses_whatsapp_phone_id ON businesses(whatsapp_phone_id);
CREATE INDEX idx_businesses_trial_end ON businesses(trial_end_date);

-- ============================================
-- BUSINESS OWNERS TABLE (Auth)
-- Links to Supabase Auth users
-- ============================================
CREATE TABLE business_owners (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    
    -- Supabase Auth Integration
    auth_user_id UUID UNIQUE NOT NULL, -- References auth.users(id) in Supabase Auth
    email VARCHAR(255) UNIQUE NOT NULL, -- Synced from Supabase Auth
    
    -- Profile
    full_name VARCHAR(255),
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_business_owners_business_id ON business_owners(business_id);
CREATE INDEX idx_business_owners_auth_user_id ON business_owners(auth_user_id);
CREATE INDEX idx_business_owners_email ON business_owners(email);

-- ============================================
-- BOT SETTINGS TABLE
-- ============================================
CREATE TABLE bot_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID UNIQUE NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    
    -- Bot Messages
    welcome_message TEXT DEFAULT 'Hello! 👋 Welcome to our business. How can I help you today?',
    default_reply TEXT DEFAULT 'Thank you for your message! Our team will get back to you shortly.',
    after_hours_message TEXT DEFAULT 'Hi! We''re currently closed. We''ll respond when we reopen. Thank you!',
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_bot_settings_business_id ON bot_settings(business_id);

-- ============================================
-- FAQs TABLE
-- ============================================
CREATE TABLE faqs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    
    -- FAQ Content
    keywords TEXT NOT NULL, -- Comma-separated: "hours, open, close, working"
    answer TEXT NOT NULL,
    
    -- Order/Priority
    priority INTEGER DEFAULT 0, -- Higher priority FAQs checked first
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_faqs_business_id ON faqs(business_id);
CREATE INDEX idx_faqs_active ON faqs(business_id, is_active);

-- ============================================
-- SERVICES TABLE
-- ============================================
CREATE TABLE services (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    
    -- Service Details
    service_name VARCHAR(255) NOT NULL,
    duration_minutes INTEGER NOT NULL, -- e.g., 30 for 30-minute haircut
    price DECIMAL(10, 2) NOT NULL,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_services_business_id ON services(business_id);
CREATE INDEX idx_services_active ON services(business_id, is_active);

-- ============================================
-- BOOKINGS TABLE
-- ============================================
CREATE TABLE bookings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    service_id UUID REFERENCES services(id) ON DELETE SET NULL,
    
    -- Customer Information
    customer_name VARCHAR(255) NOT NULL,
    customer_phone VARCHAR(50) NOT NULL,
    
    -- Booking Details
    booking_date DATE NOT NULL,
    booking_time TIME NOT NULL,
    
    -- Status
    status VARCHAR(50) DEFAULT 'pending', -- pending, confirmed, completed, cancelled
    
    -- Notes
    notes TEXT,
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_bookings_business_id ON bookings(business_id);
CREATE INDEX idx_bookings_date ON bookings(business_id, booking_date);
CREATE INDEX idx_bookings_phone ON bookings(customer_phone);

-- ============================================
-- BOOKING FLOWS TABLE (State Machine)
-- Tracks active booking flows per conversation
-- ============================================
CREATE TABLE booking_flows (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    
    -- Flow State
    stage VARCHAR(50) NOT NULL DEFAULT 'select_service', -- select_service, select_date, select_time, confirm
    service_id UUID REFERENCES services(id) ON DELETE SET NULL,
    selected_date DATE,
    selected_time TIME,
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Only one active flow per conversation
    UNIQUE(conversation_id)
);

CREATE INDEX idx_booking_flows_conversation ON booking_flows(conversation_id);
CREATE INDEX idx_booking_flows_business ON booking_flows(business_id);

-- ============================================
-- CONVERSATIONS TABLE
-- ============================================
CREATE TABLE conversations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    
    -- Customer Information
    customer_phone VARCHAR(50) NOT NULL, -- WhatsApp phone number
    customer_name VARCHAR(255),
    
    -- Last Message Info (for list view)
    last_message_text TEXT,
    last_message_time TIMESTAMP WITH TIME ZONE,
    unread_count INTEGER DEFAULT 0,
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Unique conversation per business-customer pair
    UNIQUE(business_id, customer_phone)
);

CREATE INDEX idx_conversations_business_id ON conversations(business_id);
CREATE INDEX idx_conversations_phone ON conversations(customer_phone);

-- ============================================
-- MESSAGES TABLE
-- ============================================
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    
    -- Message Details
    direction VARCHAR(20) NOT NULL, -- 'incoming' or 'outgoing'
    content TEXT NOT NULL,
    
    -- WhatsApp Metadata
    whatsapp_message_id VARCHAR(255), -- WhatsApp's message ID
    
    -- Message Status (for outgoing)
    status VARCHAR(50), -- sent, delivered, read, failed
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX idx_messages_business_id ON messages(business_id);
CREATE INDEX idx_messages_created_at ON messages(created_at);

-- ============================================
-- ANALYTICS AGGREGATIONS TABLE (Optional)
-- For faster analytics queries
-- ============================================
CREATE TABLE analytics_daily (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    
    -- Date
    date DATE NOT NULL,
    
    -- Metrics
    total_messages INTEGER DEFAULT 0,
    incoming_messages INTEGER DEFAULT 0,
    outgoing_messages INTEGER DEFAULT 0,
    total_bookings INTEGER DEFAULT 0,
    unique_customers INTEGER DEFAULT 0,
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(business_id, date)
);

CREATE INDEX idx_analytics_daily_business_date ON analytics_daily(business_id, date);

-- ============================================
-- TRIGGERS
-- ============================================

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to all tables with updated_at
CREATE TRIGGER update_businesses_updated_at BEFORE UPDATE ON businesses FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_business_owners_updated_at BEFORE UPDATE ON business_owners FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_bot_settings_updated_at BEFORE UPDATE ON bot_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_faqs_updated_at BEFORE UPDATE ON faqs FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_services_updated_at BEFORE UPDATE ON services FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_bookings_updated_at BEFORE UPDATE ON bookings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_conversations_updated_at BEFORE UPDATE ON conversations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- ROW LEVEL SECURITY (RLS) - Optional
-- Enable if using Supabase Auth with RLS
-- ============================================

-- ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE business_owners ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE bot_settings ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE faqs ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE services ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE analytics_daily ENABLE ROW LEVEL SECURITY;

-- Example RLS Policy (if using Supabase Auth):
-- CREATE POLICY "Users can only access their own business data"
--     ON faqs
--     FOR ALL
--     USING (business_id = (SELECT business_id FROM business_owners WHERE id = auth.uid()));

-- ============================================
-- SEED DATA (Optional - for testing)
-- ============================================

-- Example business
-- INSERT INTO businesses (business_name, business_type, whatsapp_phone_id, working_hours_start, working_hours_end, working_days)
-- VALUES ('Demo Salon', 'salon', '1234567890', '09:00:00', '18:00:00', '["mon","tue","wed","thu","fri"]');

-- ============================================
-- NOTES
-- ============================================

/*
Multi-tenancy approach:
- All tables (except businesses and business_owners) have business_id foreign key
- Every query MUST filter by business_id
- WhatsApp webhook identifies business via whatsapp_phone_id
- Trial enforcement: Check trial_end_date before allowing bot replies

Bot Logic Flow:
1. Webhook receives message -> lookup business by phone_number_id
2. Check if bot_active and trial not expired
3. Check working hours
4. Match keywords in FAQs
5. Fall back to default_reply if no match
6. Store conversation and message
7. Send reply via WhatsApp API

Indexes optimized for:
- Webhook lookups (whatsapp_phone_id)
- Business-scoped queries (business_id on all tables)
- Analytics date range queries
*/
