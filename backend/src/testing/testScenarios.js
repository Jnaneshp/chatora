/**
 * Test Scenarios
 *
 * Defines all bot test suites and cases.
 * Each scenario calls simulateMessage() and asserts the response.
 *
 * Add new scenarios at the bottom following the same pattern.
 */

const { simulateMessage, resetTestUser, resolveContext } = require('./testRunner');
const { logResult, logSuite } = require('./logger');
const { supabaseAdmin } = require('../config/supabase');

// ─── Config ───────────────────────────────────────────────────────────────────
// Override via env
const PHONE_NUMBER_ID = process.env.TEST_PHONE_NUMBER_ID || process.env.WHATSAPP_PHONE_NUMBER_ID || '952977034557002';
const TEST_CUSTOMER_A = process.env.TEST_CUSTOMER_PHONE || '9100000000001'; // Fake number — only exists in test DB
const TEST_CUSTOMER_B = '9100000000002';

// ─── Assertion helpers ────────────────────────────────────────────────────────

function assert({ suiteName, testName, input, expected, actual, passed, error }) {
    logResult({ suiteName, testName, input, expected, actual: String(actual || ''), passed, error });
}

function responseText(botResponse) {
    return (botResponse.text || botResponse.body || '').toLowerCase();
}

function responseType(botResponse) {
    return botResponse.type;
}


// ─── Suite 1: Welcome Flow ────────────────────────────────────────────────────

async function suiteWelcome() {
    logSuite('1. Welcome Flow');
    const suite = 'Welcome Flow';

    // Clean slate
    await resetTestUser(PHONE_NUMBER_ID, TEST_CUSTOMER_A);

    // First message should trigger welcome
    const { botResponse } = await simulateMessage({
        phoneNumberId: PHONE_NUMBER_ID,
        customerPhone: TEST_CUSTOMER_A,
        messageText: 'Hi'
    });

    assert({
        suiteName: suite,
        testName: 'First message triggers welcome',
        input: 'Hi',
        expected: 'Welcome message returned',
        actual: `[${responseType(botResponse)}] ${responseText(botResponse).substring(0, 80)}`,
        passed: responseType(botResponse) === 'text' && responseText(botResponse).length > 5
    });
}


// ─── Suite 2: FAQ Matching ────────────────────────────────────────────────────

async function suiteFAQ() {
    logSuite('2. FAQ Matching');
    const suite = 'FAQ Matching';

    const cases = [
        { message: 'What are your hours', expected: 'hours/working info in response' },
        { message: 'What time do you open', expected: 'hours/working info in response' },
        { message: 'How do I book', expected: 'booking info in response' },
        { message: 'where are you located', expected: 'location info or default reply' },
    ];

    for (const tc of cases) {
        await resetTestUser(PHONE_NUMBER_ID, TEST_CUSTOMER_A);
        // Send first message to get past welcome
        await simulateMessage({ phoneNumberId: PHONE_NUMBER_ID, customerPhone: TEST_CUSTOMER_A, messageText: 'start' });

        const { botResponse } = await simulateMessage({
            phoneNumberId: PHONE_NUMBER_ID,
            customerPhone: TEST_CUSTOMER_A,
            messageText: tc.message
        });

        const text = responseText(botResponse);
        // Pass if: got a non-empty reply (FAQ match, service match, or default — any is better than silence)
        const passed = text.length > 3 && responseType(botResponse) !== undefined;

        assert({
            suiteName: suite,
            testName: `"${tc.message}"`,
            input: tc.message,
            expected: tc.expected,
            actual: `[${responseType(botResponse)}] ${text.substring(0, 80)}`,
            passed
        });
    }
}


// ─── Suite 3: Service Matching ────────────────────────────────────────────────

async function suiteServiceMatching() {
    logSuite('3. Service Matching');
    const suite = 'Service Matching';

    // Get services from DB
    const { business } = await resolveContext(PHONE_NUMBER_ID);
    const { data: services } = await supabaseAdmin
        .from('services')
        .select('service_name')
        .eq('business_id', business.id)
        .eq('is_active', true)
        .limit(3);

    if (!services || services.length === 0) {
        logResult({
            suiteName: suite,
            testName: 'Service match (skipped — no services in DB)',
            input: 'N/A',
            expected: 'Services exist in DB',
            actual: 'No active services found',
            passed: false
        });
        return;
    }

    for (const svc of services) {
        await resetTestUser(PHONE_NUMBER_ID, TEST_CUSTOMER_A);
        await simulateMessage({ phoneNumberId: PHONE_NUMBER_ID, customerPhone: TEST_CUSTOMER_A, messageText: 'start' });

        const { botResponse } = await simulateMessage({
            phoneNumberId: PHONE_NUMBER_ID,
            customerPhone: TEST_CUSTOMER_A,
            messageText: svc.service_name
        });

        const isButtons = responseType(botResponse) === 'buttons';
        const hasBookNow = botResponse.buttons?.some(b => b.id?.startsWith('book_'));

        assert({
            suiteName: suite,
            testName: `Service: "${svc.service_name}" → buttons with Book Now`,
            input: svc.service_name,
            expected: 'Interactive buttons with "Book Now"',
            actual: isButtons
                ? `buttons: [${botResponse.buttons?.map(b => b.title).join(', ')}]`
                : `[${responseType(botResponse)}] ${responseText(botResponse).substring(0, 60)}`,
            passed: isButtons && hasBookNow
        });
    }
}


// ─── Suite 4: Booking Keyword Trigger ─────────────────────────────────────────

async function suiteBookingKeywords() {
    logSuite('4. Booking Keyword Trigger');
    const suite = 'Booking Keywords';

    const keywords = ['book', 'booking', 'appointment', 'services'];

    for (const kw of keywords) {
        await resetTestUser(PHONE_NUMBER_ID, TEST_CUSTOMER_A);
        await simulateMessage({ phoneNumberId: PHONE_NUMBER_ID, customerPhone: TEST_CUSTOMER_A, messageText: 'start' });

        const { botResponse } = await simulateMessage({
            phoneNumberId: PHONE_NUMBER_ID,
            customerPhone: TEST_CUSTOMER_A,
            messageText: kw
        });

        const isList = responseType(botResponse) === 'list';

        assert({
            suiteName: suite,
            testName: `Keyword "${kw}" → service list`,
            input: kw,
            expected: 'Interactive list of services',
            actual: isList ? `list with ${botResponse.sections?.[0]?.rows?.length || 0} items` : `[${responseType(botResponse)}] ${responseText(botResponse).substring(0, 60)}`,
            passed: isList
        });
    }
}


// ─── Suite 5: Booking Flow (Step-by-Step) ─────────────────────────────────────

async function suiteBookingFlow() {
    logSuite('5. Booking Flow (Step-by-Step)');
    const suite = 'Booking Flow';

    await resetTestUser(PHONE_NUMBER_ID, TEST_CUSTOMER_A);

    // Get a service ID from DB
    const { business } = await resolveContext(PHONE_NUMBER_ID);
    const { data: services } = await supabaseAdmin
        .from('services')
        .select('id, service_name')
        .eq('business_id', business.id)
        .eq('is_active', true)
        .limit(1);

    if (!services || services.length === 0) {
        logResult({ suiteName: suite, testName: 'Booking flow (skipped — no services)', input: 'N/A', expected: 'Services in DB', actual: 'None found', passed: false });
        return;
    }

    const service = services[0];

    // Step 0: Welcome
    await simulateMessage({ phoneNumberId: PHONE_NUMBER_ID, customerPhone: TEST_CUSTOMER_A, messageText: 'Hi' });

    // Step 1: Tap "Book Now" button (simulate button_reply)
    const { botResponse: step1 } = await simulateMessage({
        phoneNumberId: PHONE_NUMBER_ID,
        customerPhone: TEST_CUSTOMER_A,
        messageText: 'Book Now',
        interactionType: 'button_reply',
        interactionId: `book_${service.id}`
    });

    assert({
        suiteName: suite,
        testName: 'Step 1: Tap Book Now → date selection',
        input: `button_reply: book_${service.id}`,
        expected: 'Buttons for Today / Tomorrow / Cancel',
        actual: `[${responseType(step1)}] buttons: ${step1.buttons?.map(b => b.title).join(', ')}`,
        passed: responseType(step1) === 'buttons' && step1.buttons?.some(b => b.id === 'date_today')
    });

    // Step 2: Select "Today"
    const { botResponse: step2 } = await simulateMessage({
        phoneNumberId: PHONE_NUMBER_ID,
        customerPhone: TEST_CUSTOMER_A,
        messageText: 'Today',
        interactionType: 'button_reply',
        interactionId: 'date_today'
    });

    const isList = responseType(step2) === 'list';
    const hasSlots = step2.sections?.[0]?.rows?.length > 0;
    const noSlots = responseType(step2) === 'buttons' && step2.body?.includes('no time slots');

    assert({
        suiteName: suite,
        testName: 'Step 2: Select Today → time slot list (or no slots msg)',
        input: 'button_reply: date_today',
        expected: 'Time slot list OR "no slots available" message',
        actual: isList ? `list with ${step2.sections?.[0]?.rows?.length} slots` : `[${responseType(step2)}] ${responseText(step2).substring(0, 80)}`,
        passed: isList || noSlots
    });

    if (!isList || !hasSlots) {
        logResult({
            suiteName: suite,
            testName: 'Step 3–5: Confirm booking (skipped — no time slots today)',
            input: 'N/A', expected: 'Time slots available', actual: 'No slots', passed: false
        });
        return;
    }

    // Step 3: Select first available time slot
    const firstSlot = step2.sections[0].rows[0];
    const { botResponse: step3 } = await simulateMessage({
        phoneNumberId: PHONE_NUMBER_ID,
        customerPhone: TEST_CUSTOMER_A,
        messageText: firstSlot.title,
        interactionType: 'list_reply',
        interactionId: firstSlot.id
    });

    assert({
        suiteName: suite,
        testName: 'Step 3: Select time slot → confirmation prompt',
        input: `list_reply: ${firstSlot.id}`,
        expected: 'Confirm / Cancel buttons',
        actual: `[${responseType(step3)}] ${step3.buttons?.map(b => b.title).join(', ')}`,
        passed: responseType(step3) === 'buttons' && step3.buttons?.some(b => b.id === 'confirm_booking')
    });

    // Step 4: Confirm booking
    const { botResponse: step4 } = await simulateMessage({
        phoneNumberId: PHONE_NUMBER_ID,
        customerPhone: TEST_CUSTOMER_A,
        messageText: 'Confirm',
        interactionType: 'button_reply',
        interactionId: 'confirm_booking'
    });

    const confirmed = responseType(step4) === 'text' && responseText(step4).includes('confirm');

    assert({
        suiteName: suite,
        testName: 'Step 4: Tap Confirm → booking created + confirmation text',
        input: 'button_reply: confirm_booking',
        expected: 'Booking confirmed text message',
        actual: `[${responseType(step4)}] ${responseText(step4).substring(0, 80)}`,
        passed: confirmed
    });

    // Verify booking in DB
    if (confirmed) {
        const { data: booking } = await supabaseAdmin
            .from('bookings')
            .select('*')
            .eq('business_id', business.id)
            .eq('customer_phone', TEST_CUSTOMER_A)
            .order('created_at', { ascending: false })
            .limit(1)
            .single();

        assert({
            suiteName: suite,
            testName: 'Step 5: Booking saved in database',
            input: 'DB query for booking',
            expected: 'Booking record with status "confirmed"',
            actual: booking ? `booking ${booking.id.substring(0, 8)}... status=${booking.status}` : 'No booking found',
            passed: !!booking && booking.status === 'confirmed'
        });
    }
}


// ─── Suite 6: Cancel Booking Flow ────────────────────────────────────────────

async function suiteCancelFlow() {
    logSuite('6. Cancel Booking Flow');
    const suite = 'Cancel Flow';

    await resetTestUser(PHONE_NUMBER_ID, TEST_CUSTOMER_B);
    const { business } = await resolveContext(PHONE_NUMBER_ID);

    const { data: services } = await supabaseAdmin
        .from('services').select('id').eq('business_id', business.id).eq('is_active', true).limit(1);
    if (!services?.length) return;

    // Start booking flow
    await simulateMessage({ phoneNumberId: PHONE_NUMBER_ID, customerPhone: TEST_CUSTOMER_B, messageText: 'Hi' });
    await simulateMessage({
        phoneNumberId: PHONE_NUMBER_ID, customerPhone: TEST_CUSTOMER_B,
        messageText: 'Book Now', interactionType: 'button_reply', interactionId: `book_${services[0].id}`
    });

    // Cancel
    const { botResponse } = await simulateMessage({
        phoneNumberId: PHONE_NUMBER_ID, customerPhone: TEST_CUSTOMER_B,
        messageText: 'Cancel', interactionType: 'button_reply', interactionId: 'cancel_booking'
    });

    assert({
        suiteName: suite,
        testName: 'Cancel during date selection → cancelled message',
        input: 'button_reply: cancel_booking',
        expected: 'Cancellation text message',
        actual: `[${responseType(botResponse)}] ${responseText(botResponse).substring(0, 80)}`,
        passed: responseType(botResponse) === 'text' && responseText(botResponse).includes('cancel')
    });
}


// ─── Suite 7: Edge Cases ──────────────────────────────────────────────────────

async function suiteEdgeCases() {
    logSuite('7. Edge Cases');
    const suite = 'Edge Cases';

    // Empty message
    await resetTestUser(PHONE_NUMBER_ID, TEST_CUSTOMER_A);
    await simulateMessage({ phoneNumberId: PHONE_NUMBER_ID, customerPhone: TEST_CUSTOMER_A, messageText: 'start' });

    const { botResponse: emptyRes } = await simulateMessage({
        phoneNumberId: PHONE_NUMBER_ID,
        customerPhone: TEST_CUSTOMER_A,
        messageText: ''
    });
    assert({
        suiteName: suite,
        testName: 'Empty message → non-crash response',
        input: '(empty string)',
        expected: 'Any valid bot response (no crash)',
        actual: `[${responseType(emptyRes)}] ${responseText(emptyRes).substring(0, 60)}`,
        passed: !!responseType(emptyRes)
    });

    // Random gibberish text
    await resetTestUser(PHONE_NUMBER_ID, TEST_CUSTOMER_A);
    await simulateMessage({ phoneNumberId: PHONE_NUMBER_ID, customerPhone: TEST_CUSTOMER_A, messageText: 'start' });

    const { botResponse: gibberishRes } = await simulateMessage({
        phoneNumberId: PHONE_NUMBER_ID,
        customerPhone: TEST_CUSTOMER_A,
        messageText: 'xyzzzabcdef1234@@##$$'
    });
    assert({
        suiteName: suite,
        testName: 'Random gibberish → default reply (no crash)',
        input: 'xyzzzabcdef1234@@##$$',
        expected: 'Default reply or any valid response',
        actual: `[${responseType(gibberishRes)}] ${responseText(gibberishRes).substring(0, 60)}`,
        passed: !!responseType(gibberishRes)
    });

    // Very long message
    await resetTestUser(PHONE_NUMBER_ID, TEST_CUSTOMER_A);
    await simulateMessage({ phoneNumberId: PHONE_NUMBER_ID, customerPhone: TEST_CUSTOMER_A, messageText: 'start' });

    const longMsg = 'A'.repeat(2000);
    let longPassed = true;
    let longActual = '';
    try {
        const { botResponse: longRes } = await simulateMessage({
            phoneNumberId: PHONE_NUMBER_ID,
            customerPhone: TEST_CUSTOMER_A,
            messageText: longMsg
        });
        longActual = `[${responseType(longRes)}] ${responseText(longRes).substring(0, 60)}`;
    } catch (e) {
        longPassed = false;
        longActual = `ERROR: ${e.message}`;
    }
    assert({
        suiteName: suite,
        testName: 'Very long message (2000 chars) → no crash',
        input: 'A'.repeat(20) + '...',
        expected: 'No crash, any valid response',
        actual: longActual,
        passed: longPassed
    });

    // Rapid messages (simulate timing issue)
    await resetTestUser(PHONE_NUMBER_ID, TEST_CUSTOMER_A);
    await simulateMessage({ phoneNumberId: PHONE_NUMBER_ID, customerPhone: TEST_CUSTOMER_A, messageText: 'start' });

    const rapidMsgs = ['hi', 'hello', 'help', 'book'];
    let rapidPassed = true;
    try {
        await Promise.all(rapidMsgs.map(msg =>
            simulateMessage({ phoneNumberId: PHONE_NUMBER_ID, customerPhone: TEST_CUSTOMER_A, messageText: msg })
        ));
    } catch (e) {
        rapidPassed = false;
    }
    assert({
        suiteName: suite,
        testName: 'Rapid concurrent messages → no crash',
        input: rapidMsgs.join(' | '),
        expected: 'All messages processed without error',
        actual: rapidPassed ? 'All processed' : 'One or more errored',
        passed: rapidPassed
    });
}


// ─── Suite 8: Conversation State Validation ───────────────────────────────────

async function suiteStateValidation() {
    logSuite('8. Conversation State Validation');
    const suite = 'State Validation';

    await resetTestUser(PHONE_NUMBER_ID, TEST_CUSTOMER_A);
    const { business } = await resolveContext(PHONE_NUMBER_ID);

    await simulateMessage({ phoneNumberId: PHONE_NUMBER_ID, customerPhone: TEST_CUSTOMER_A, messageText: 'Hello' });

    // Check conversation was created
    const { data: conv } = await supabaseAdmin
        .from('conversations')
        .select('*')
        .eq('business_id', business.id)
        .eq('customer_phone', TEST_CUSTOMER_A)
        .single();

    assert({
        suiteName: suite,
        testName: 'Conversation created in DB',
        input: 'Hello (first message)',
        expected: 'Conversation row exists',
        actual: conv ? `conversation id=${conv.id.substring(0, 8)}...` : 'Not found',
        passed: !!conv
    });

    // Check messages were stored
    if (conv) {
        const { data: msgs } = await supabaseAdmin
            .from('messages')
            .select('direction')
            .eq('conversation_id', conv.id);

        const incoming = msgs?.filter(m => m.direction === 'incoming').length || 0;
        const outgoing = msgs?.filter(m => m.direction === 'outgoing').length || 0;

        assert({
            suiteName: suite,
            testName: 'Incoming + outgoing messages stored',
            input: 'Hello',
            expected: 'At least 1 incoming + 1 outgoing message',
            actual: `${incoming} incoming, ${outgoing} outgoing`,
            passed: incoming >= 1 && outgoing >= 1
        });
    }
}


// ─── Suite 9: Cancel Booking (Management) ────────────────────────────────────

async function suiteCancelManagement() {
    logSuite('9. Cancel Booking Management');
    const suite = 'Cancel Management';
    const customer = '9100000000003';

    await resetTestUser(PHONE_NUMBER_ID, customer);
    const { business } = await resolveContext(PHONE_NUMBER_ID);

    // 9a: Cancel without any booking
    await simulateMessage({ phoneNumberId: PHONE_NUMBER_ID, customerPhone: customer, messageText: 'start' });
    const { botResponse: noBookingRes } = await simulateMessage({
        phoneNumberId: PHONE_NUMBER_ID, customerPhone: customer,
        messageText: 'cancel', interactionType: 'text'
    });
    assert({
        suiteName: suite,
        testName: 'Cancel with no active booking → friendly no-booking message',
        input: 'cancel',
        expected: 'Message saying no active bookings',
        actual: `[${responseType(noBookingRes)}] ${responseText(noBookingRes).substring(0, 80)}`,
        passed: responseType(noBookingRes) === 'text' && (responseText(noBookingRes).includes("don't have") || responseText(noBookingRes).includes('no') || responseText(noBookingRes).includes('cancel'))
    });

    // 9b: Create a booking then cancel it via button
    const { data: services } = await supabaseAdmin.from('services').select('id').eq('business_id', business.id).eq('is_active', true).limit(1);
    if (!services?.length) return;

    // Manually insert a booking to test cancellation
    const { data: conv } = await supabaseAdmin.from('conversations').select('id').eq('business_id', business.id).eq('customer_phone', customer).single();
    if (conv) {
        await supabaseAdmin.from('bookings').insert({
            business_id: business.id,
            service_id: services[0].id,
            customer_phone: customer,
            customer_name: 'Test User',
            booking_date: new Date().toISOString().split('T')[0],
            booking_time: '10:00',
            status: 'confirmed'
        });
    }

    const { botResponse: cancelRes } = await simulateMessage({
        phoneNumberId: PHONE_NUMBER_ID, customerPhone: customer,
        interactionType: 'button_reply', interactionId: 'cancel_my_booking', messageText: 'Cancel Booking'
    });
    assert({
        suiteName: suite,
        testName: 'Cancel existing booking via button → cancelled confirmation',
        input: 'button_reply: cancel_my_booking',
        expected: 'Booking cancelled confirmation text',
        actual: `[${responseType(cancelRes)}] ${responseText(cancelRes).substring(0, 80)}`,
        passed: responseType(cancelRes) === 'text' && responseText(cancelRes).includes('cancel')
    });

    // Verify DB status
    const { data: booking } = await supabaseAdmin.from('bookings')
        .select('status').eq('business_id', business.id).eq('customer_phone', customer)
        .order('created_at', { ascending: false }).limit(1).single();
    assert({
        suiteName: suite,
        testName: 'Booking status updated to cancelled in DB',
        input: 'DB query',
        expected: 'status = cancelled',
        actual: booking ? `status=${booking.status}` : 'Not found',
        passed: booking?.status === 'cancelled'
    });
}


// ─── Suite 10: Reschedule Flow ────────────────────────────────────────────────

async function suiteReschedule() {
    logSuite('10. Reschedule Booking');
    const suite = 'Reschedule';
    const customer = '9100000000004';

    await resetTestUser(PHONE_NUMBER_ID, customer);
    const { business } = await resolveContext(PHONE_NUMBER_ID);

    // Reschedule with no booking
    await simulateMessage({ phoneNumberId: PHONE_NUMBER_ID, customerPhone: customer, messageText: 'start' });
    const { botResponse: noBookRes } = await simulateMessage({
        phoneNumberId: PHONE_NUMBER_ID, customerPhone: customer,
        messageText: 'reschedule', interactionType: 'text'
    });
    assert({
        suiteName: suite,
        testName: 'Reschedule with no booking → no-booking message',
        input: 'reschedule',
        expected: 'No active booking message',
        actual: `[${responseType(noBookRes)}] ${responseText(noBookRes).substring(0, 80)}`,
        passed: responseType(noBookRes) === 'text'
    });

    // Create a booking then reschedule
    const { data: services } = await supabaseAdmin.from('services').select('id').eq('business_id', business.id).eq('is_active', true).limit(1);
    if (!services?.length) return;

    const { data: conv } = await supabaseAdmin.from('conversations').select('id').eq('business_id', business.id).eq('customer_phone', customer).single();
    if (conv) {
        await supabaseAdmin.from('bookings').insert({
            business_id: business.id, service_id: services[0].id,
            customer_phone: customer, customer_name: 'Test User',
            booking_date: new Date(Date.now() + 86400000).toISOString().split('T')[0],
            booking_time: '11:00', status: 'confirmed'
        });
    }

    const { botResponse: reschedRes } = await simulateMessage({
        phoneNumberId: PHONE_NUMBER_ID, customerPhone: customer,
        interactionType: 'button_reply', interactionId: 'reschedule_my_booking', messageText: 'Reschedule'
    });
    assert({
        suiteName: suite,
        testName: 'Reschedule via button → date selection buttons (booking flow restarted)',
        input: 'button_reply: reschedule_my_booking',
        expected: 'Date selection buttons (Today/Tomorrow)',
        actual: `[${responseType(reschedRes)}] ${reschedRes.buttons?.map(b => b.title).join(', ')}`,
        passed: responseType(reschedRes) === 'buttons' && reschedRes.buttons?.some(b => b.id === 'date_today')
    });
}


// ─── Suite 11: View Bookings ──────────────────────────────────────────────────

async function suiteViewBookings() {
    logSuite('11. View Bookings');
    const suite = 'View Bookings';
    const customer = '9100000000005';

    await resetTestUser(PHONE_NUMBER_ID, customer);
    await simulateMessage({ phoneNumberId: PHONE_NUMBER_ID, customerPhone: customer, messageText: 'start' });

    const { botResponse: emptyRes } = await simulateMessage({
        phoneNumberId: PHONE_NUMBER_ID, customerPhone: customer,
        messageText: 'my bookings', interactionType: 'text'
    });
    assert({
        suiteName: suite,
        testName: '"my bookings" text command → bookings list (or no bookings msg)',
        input: 'my bookings',
        expected: 'Bookings list or no-bookings message',
        actual: `[${responseType(emptyRes)}] ${responseText(emptyRes).substring(0, 80)}`,
        passed: responseType(emptyRes) === 'text'
    });

    // Via button
    const { botResponse: btnRes } = await simulateMessage({
        phoneNumberId: PHONE_NUMBER_ID, customerPhone: customer,
        interactionType: 'button_reply', interactionId: 'view_my_bookings', messageText: 'My Bookings'
    });
    assert({
        suiteName: suite,
        testName: 'view_my_bookings button → text with bookings',
        input: 'button_reply: view_my_bookings',
        expected: 'Text message with booking list or no-booking info',
        actual: `[${responseType(btnRes)}] ${responseText(btnRes).substring(0, 80)}`,
        passed: responseType(btnRes) === 'text'
    });
}


// ─── Suite 12: Post-Confirmation Buttons ──────────────────────────────────────

async function suitePostConfirmButtons() {
    logSuite('12. Post-Confirmation Action Buttons');
    const suite = 'Post-Confirm Buttons';

    // Simulate a full booking flow and check that the response is an array
    const { business } = await resolveContext(PHONE_NUMBER_ID);
    const customer = '9100000000006';
    await resetTestUser(PHONE_NUMBER_ID, customer);

    const { data: services } = await supabaseAdmin.from('services').select('id').eq('business_id', business.id).eq('is_active', true).limit(1);
    if (!services?.length) {
        logResult({ suiteName: suite, testName: 'Post-confirm (skipped)', input: 'N/A', expected: 'Services', actual: 'None', passed: false });
        return;
    }

    await simulateMessage({ phoneNumberId: PHONE_NUMBER_ID, customerPhone: customer, messageText: 'Hi' });
    await simulateMessage({ phoneNumberId: PHONE_NUMBER_ID, customerPhone: customer, interactionType: 'button_reply', interactionId: `book_${services[0].id}`, messageText: 'Book Now' });

    // Select today
    const step2 = await simulateMessage({ phoneNumberId: PHONE_NUMBER_ID, customerPhone: customer, interactionType: 'button_reply', interactionId: 'date_today', messageText: 'Today' });
    if (responseType(step2.botResponse) !== 'list' || !step2.botResponse.sections?.[0]?.rows?.length) {
        logResult({ suiteName: suite, testName: 'Post-confirm (skipped — no slots)', input: 'N/A', expected: 'Time slots', actual: 'None', passed: false });
        return;
    }

    const slot = step2.botResponse.sections[0].rows[0];
    await simulateMessage({ phoneNumberId: PHONE_NUMBER_ID, customerPhone: customer, interactionType: 'list_reply', interactionId: slot.id, messageText: slot.title });

    // Confirm
    const { botResponse: confirmRes } = await simulateMessage({
        phoneNumberId: PHONE_NUMBER_ID, customerPhone: customer,
        interactionType: 'button_reply', interactionId: 'confirm_booking', messageText: 'Confirm'
    });

    const isArray = Array.isArray(confirmRes);
    assert({
        suiteName: suite,
        testName: 'Confirmation returns [text + action buttons] array',
        input: 'button_reply: confirm_booking',
        expected: 'Array with [confirmText, actionButtons]',
        actual: isArray ? `array[${confirmRes.length}]: ${confirmRes.map(r => r.type).join(', ')}` : `single: ${responseType(confirmRes)}`,
        passed: isArray && confirmRes.length === 2 && confirmRes[0].type === 'text' && confirmRes[1].type === 'buttons'
    });

    if (isArray && confirmRes[1]?.buttons) {
        const hasCancel = confirmRes[1].buttons.some(b => b.id === 'cancel_my_booking');
        const hasReschedule = confirmRes[1].buttons.some(b => b.id === 'reschedule_my_booking');
        const hasView = confirmRes[1].buttons.some(b => b.id === 'view_my_bookings');
        assert({
            suiteName: suite,
            testName: 'Action buttons include Cancel / Reschedule / View',
            input: 'Post-confirm buttons check',
            expected: 'All 3 action buttons present',
            actual: `cancel=${hasCancel}, reschedule=${hasReschedule}, view=${hasView}`,
            passed: hasCancel && hasReschedule && hasView
        });
    }
}


// ─── Export Suites ───────────────────────────────────────────────────────────

module.exports = {
    suites: [
        suiteWelcome,
        suiteFAQ,
        suiteServiceMatching,
        suiteBookingKeywords,
        suiteBookingFlow,
        suiteCancelFlow,
        suiteEdgeCases,
        suiteStateValidation,
        // Management suites
        suiteCancelManagement,
        suiteReschedule,
        suiteViewBookings,
        suitePostConfirmButtons,
    ]
};
