/**
 * WhatsApp Service
 * 
 * Handles WhatsApp Cloud API interactions:
 * - Send text messages
 * - Send interactive button messages
 * - Send interactive list messages
 * - Mark messages as read
 */

const axios = require('axios');

const WHATSAPP_API_URL = process.env.WHATSAPP_API_URL || 'https://graph.facebook.com';
const WHATSAPP_API_VERSION = process.env.WHATSAPP_API_VERSION || 'v21.0';
const WHATSAPP_ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;

/**
 * Send Text Message
 */
async function sendTextMessage(phoneNumberId, recipientPhone, messageText) {
    try {
        const url = `${WHATSAPP_API_URL}/${WHATSAPP_API_VERSION}/${phoneNumberId}/messages`;

        const response = await axios.post(
            url,
            {
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                to: recipientPhone,
                type: 'text',
                text: {
                    preview_url: false,
                    body: messageText
                }
            },
            {
                headers: {
                    'Authorization': `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        console.log('WhatsApp message sent:', {
            to: recipientPhone,
            messageId: response.data.messages?.[0]?.id
        });

        return {
            success: true,
            messageId: response.data.messages?.[0]?.id,
            data: response.data
        };
    } catch (error) {
        console.error('WhatsApp send message error:', error.response?.data || error.message);
        return {
            success: false,
            error: error.response?.data || error.message
        };
    }
}

/**
 * Send Interactive Button Message
 * 
 * Sends a message with up to 3 reply buttons.
 * 
 * @param {string} phoneNumberId - WhatsApp phone number ID
 * @param {string} recipientPhone - Recipient's phone number
 * @param {string} bodyText - Message body text
 * @param {Array} buttons - Array of { id, title } (max 3, title max 20 chars)
 * @returns {Promise<object>} - API response
 */
async function sendInteractiveButtons(phoneNumberId, recipientPhone, bodyText, buttons) {
    try {
        const url = `${WHATSAPP_API_URL}/${WHATSAPP_API_VERSION}/${phoneNumberId}/messages`;

        const formattedButtons = buttons.slice(0, 3).map(btn => ({
            type: 'reply',
            reply: {
                id: btn.id,
                title: btn.title.substring(0, 20) // WhatsApp 20 char limit
            }
        }));

        const response = await axios.post(
            url,
            {
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                to: recipientPhone,
                type: 'interactive',
                interactive: {
                    type: 'button',
                    body: { text: bodyText },
                    action: {
                        buttons: formattedButtons
                    }
                }
            },
            {
                headers: {
                    'Authorization': `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        console.log('WhatsApp interactive buttons sent:', {
            to: recipientPhone,
            messageId: response.data.messages?.[0]?.id,
            buttonCount: formattedButtons.length
        });

        return {
            success: true,
            messageId: response.data.messages?.[0]?.id,
            data: response.data
        };
    } catch (error) {
        console.error('WhatsApp interactive buttons error:', error.response?.data || error.message);
        return {
            success: false,
            error: error.response?.data || error.message
        };
    }
}

/**
 * Send Interactive List Message
 * 
 * Sends a message with a list selector (up to 10 rows per section).
 * 
 * @param {string} phoneNumberId - WhatsApp phone number ID
 * @param {string} recipientPhone - Recipient's phone number
 * @param {string} bodyText - Message body text
 * @param {string} buttonLabel - Label for the list button (max 20 chars)
 * @param {Array} sections - Array of { title, rows: [{ id, title, description }] }
 * @returns {Promise<object>} - API response
 */
async function sendInteractiveList(phoneNumberId, recipientPhone, bodyText, buttonLabel, sections) {
    try {
        const url = `${WHATSAPP_API_URL}/${WHATSAPP_API_VERSION}/${phoneNumberId}/messages`;

        // Enforce WhatsApp limits
        const formattedSections = sections.map(section => ({
            title: section.title.substring(0, 24),
            rows: section.rows.slice(0, 10).map(row => ({
                id: row.id,
                title: row.title.substring(0, 24),
                description: row.description ? row.description.substring(0, 72) : undefined
            }))
        }));

        const response = await axios.post(
            url,
            {
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                to: recipientPhone,
                type: 'interactive',
                interactive: {
                    type: 'list',
                    body: { text: bodyText },
                    action: {
                        button: buttonLabel.substring(0, 20),
                        sections: formattedSections
                    }
                }
            },
            {
                headers: {
                    'Authorization': `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        console.log('WhatsApp interactive list sent:', {
            to: recipientPhone,
            messageId: response.data.messages?.[0]?.id,
            sectionCount: formattedSections.length
        });

        return {
            success: true,
            messageId: response.data.messages?.[0]?.id,
            data: response.data
        };
    } catch (error) {
        console.error('WhatsApp interactive list error:', error.response?.data || error.message);
        return {
            success: false,
            error: error.response?.data || error.message
        };
    }
}

/**
 * Mark Message as Read
 */
async function markMessageAsRead(phoneNumberId, messageId) {
    try {
        const url = `${WHATSAPP_API_URL}/${WHATSAPP_API_VERSION}/${phoneNumberId}/messages`;

        const response = await axios.post(
            url,
            {
                messaging_product: 'whatsapp',
                status: 'read',
                message_id: messageId
            },
            {
                headers: {
                    'Authorization': `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        return {
            success: true,
            data: response.data
        };
    } catch (error) {
        console.error('WhatsApp mark as read error:', error.response?.data || error.message);
        return {
            success: false,
            error: error.response?.data || error.message
        };
    }
}

module.exports = {
    sendTextMessage,
    sendInteractiveButtons,
    sendInteractiveList,
    markMessageAsRead
};
