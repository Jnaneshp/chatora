/**
 * runTests.js — CLI Test Entrypoint
 *
 * Run all bot test scenarios and print a coverage report.
 *
 * Usage:
 *   npm run test:bot
 *   node src/testing/runTests.js
 *
 * Options (via env):
 *   TEST_MODE=true          Enable full pipeline debug logs
 *   TEST_PHONE_NUMBER_ID=   Override phone number ID for context lookup
 *   TEST_CUSTOMER_PHONE=    Override customer phone used in tests
 *
 * These test conversations use isolated fake phone numbers (9100000000001/2)
 * and are automatically cleaned up after each suite run.
 */

require('dotenv').config();

const { suites } = require('./testScenarios');
const { printReport, resetResults } = require('./logger');

const COLORS = {
    bold: '\x1b[1m',
    cyan: '\x1b[36m',
    dim: '\x1b[2m',
    reset: '\x1b[0m',
};

async function main() {
    console.log('\n' + COLORS.bold + COLORS.cyan);
    console.log('╔══════════════════════════════════════════════════════╗');
    console.log('║       🤖  Business Buddy Bot — Test Suite           ║');
    console.log('╚══════════════════════════════════════════════════════╝');
    console.log(COLORS.reset);

    if (process.env.TEST_MODE === 'true') {
        console.log(COLORS.dim + '  Debug mode ON — full pipeline logs enabled\n' + COLORS.reset);
    }

    const startTime = Date.now();
    resetResults();

    // Run each suite sequentially (order matters for conversation state)
    for (const suite of suites) {
        try {
            await suite();
        } catch (error) {
            console.error(`\n  ⚠️  Suite crashed: ${error.message}`);
            if (process.env.TEST_MODE === 'true') console.error(error.stack);
        }
    }

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`\n${COLORS.dim}  ⏱  Completed in ${elapsed}s${COLORS.reset}`);

    const { failed } = printReport();

    // Exit with error code if tests failed (useful for CI)
    process.exit(failed > 0 ? 1 : 0);
}

main().catch(err => {
    console.error('\n❌ Fatal error running tests:', err.message);
    console.error(err.stack);
    process.exit(1);
});
