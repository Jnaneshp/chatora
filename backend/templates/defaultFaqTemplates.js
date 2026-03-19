/**
 * Default FAQ Templates
 * 
 * Pre-built FAQ sets for different business types.
 * Used to auto-seed FAQs when a new business signs up.
 * 
 * Each template is an array of FAQ objects with:
 * - keywords: comma-separated search terms
 * - answer: the bot reply
 * - priority: higher = matched first (1-10)
 * - is_active: whether the FAQ is live
 */

const salonTemplate = [
    {
        keywords: 'hours, business hours, open, close, timing, timings, when open',
        answer: '🕐 Our business hours are Monday to Friday, 9:00 AM to 6:00 PM. We are closed on weekends and public holidays.',
        priority: 10,
        is_active: true
    },
    {
        keywords: 'price, pricing, cost, how much, rate, rates, charges, fees',
        answer: '💰 Our pricing varies by service. Here are some popular ones:\n• Haircut: $25-40\n• Hair Color: $60-120\n• Facial: $45-80\n• Manicure: $20-35\nReply with the service name for exact pricing!',
        priority: 9,
        is_active: true
    },
    {
        keywords: 'appointment, book, booking, schedule, reserve, slot',
        answer: '📅 To book an appointment:\n1. Reply with your preferred date and time\n2. Choose your service\n3. We\'ll confirm your booking!\n\nOr call us directly to schedule.',
        priority: 8,
        is_active: true
    },
    {
        keywords: 'location, address, where, directions, map, find you',
        answer: '📍 We are located at [Your Address Here]. You can find us on Google Maps by searching for our business name.\n\nParking is available nearby.',
        priority: 7,
        is_active: true
    },
    {
        keywords: 'contact, phone, call, email, reach, number',
        answer: '📞 You can reach us at:\n• Phone: [Your Phone]\n• Email: [Your Email]\n• WhatsApp: You\'re already here! 😊\n\nWe typically respond within 30 minutes during business hours.',
        priority: 6,
        is_active: true
    },
    {
        keywords: 'services, menu, what do you offer, offerings, treatments',
        answer: '✨ We offer a wide range of services:\n• Haircuts & Styling\n• Hair Coloring\n• Facials & Skincare\n• Manicure & Pedicure\n• Waxing\n• Bridal Packages\n\nAsk about any service for more details!',
        priority: 5,
        is_active: true
    },
    {
        keywords: 'cancel, cancellation, reschedule, change appointment',
        answer: '🔄 To cancel or reschedule:\n• Please give at least 24 hours notice\n• Reply with your booking details and preferred new time\n• Cancellations within 24 hours may incur a fee\n\nWe\'re happy to find a time that works for you!',
        priority: 4,
        is_active: true
    },
    {
        keywords: 'payment, pay, cash, card, upi, gpay, online payment',
        answer: '💳 We accept multiple payment methods:\n• Cash\n• Credit/Debit Cards\n• UPI (GPay, PhonePe, Paytm)\n• Online Bank Transfer\n\nPayment is collected after your service is completed.',
        priority: 3,
        is_active: true
    }
];

/**
 * Template registry — add new business types here.
 * Falls back to 'default' (salon) if type not found.
 */
const templates = {
    salon: salonTemplate,
    default: salonTemplate
};

/**
 * Get FAQ template for a business type.
 * 
 * @param {string} businessType - e.g. 'salon', 'restaurant', 'clinic'
 * @returns {Array} array of FAQ objects
 */
function getTemplate(businessType) {
    const type = (businessType || 'default').toLowerCase();
    return templates[type] || templates.default;
}

module.exports = { getTemplate, templates };
