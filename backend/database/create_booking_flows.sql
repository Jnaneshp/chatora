-- Run this in Supabase SQL Editor to create the booking_flows table
CREATE TABLE IF NOT EXISTS booking_flows (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    stage VARCHAR(50) NOT NULL DEFAULT 'select_service',
    service_id UUID REFERENCES services(id) ON DELETE SET NULL,
    selected_date DATE,
    selected_time TIME,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(conversation_id)
);

CREATE INDEX IF NOT EXISTS idx_booking_flows_conversation ON booking_flows(conversation_id);
CREATE INDEX IF NOT EXISTS idx_booking_flows_business ON booking_flows(business_id);

-- Add trigger for auto-updating updated_at
CREATE TRIGGER update_booking_flows_updated_at 
    BEFORE UPDATE ON booking_flows 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();
