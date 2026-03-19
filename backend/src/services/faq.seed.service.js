/**
 * FAQ Seeding Service
 * 
 * Seeds default FAQs for a newly created business.
 * Only runs once per business — skips if FAQs already exist.
 */

const { supabaseAdmin } = require('../config/supabase');
const { getTemplate } = require('../../templates/defaultFaqTemplates');

/**
 * Seed default FAQs for a business.
 * 
 * @param {string} businessId - UUID of the newly created business
 * @param {string} businessType - Type of business (e.g. 'salon', 'restaurant')
 * @returns {Promise<{ success: boolean, count: number }>}
 */
async function seedDefaultFaqs(businessId, businessType = 'default') {
    try {
        // Guard: Don't seed if FAQs already exist for this business
        const { count } = await supabaseAdmin
            .from('faqs')
            .select('*', { count: 'exact', head: true })
            .eq('business_id', businessId);

        if (count > 0) {
            console.log(`FAQ seeding skipped - business ${businessId} already has ${count} FAQs`);
            return { success: true, count: 0 };
        }

        // Get template for this business type
        const template = getTemplate(businessType);

        // Prepare FAQ rows with business_id
        const faqRows = template.map(faq => ({
            business_id: businessId,
            keywords: faq.keywords,
            answer: faq.answer,
            priority: faq.priority,
            is_active: faq.is_active
        }));

        // Bulk insert
        const { data, error } = await supabaseAdmin
            .from('faqs')
            .insert(faqRows)
            .select();

        if (error) {
            console.error('FAQ seeding error:', error);
            return { success: false, count: 0 };
        }

        console.log(`✅ Seeded ${data.length} default FAQs for business ${businessId} (type: ${businessType})`);
        return { success: true, count: data.length };

    } catch (error) {
        console.error('FAQ seeding unexpected error:', error);
        return { success: false, count: 0 };
    }
}

module.exports = { seedDefaultFaqs };
