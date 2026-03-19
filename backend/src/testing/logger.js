/**
 * Test Logger
 *
 * Structured logging for test results.
 * Tracks individual test cases and produces a final coverage report.
 */

const results = [];

const COLORS = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    cyan: '\x1b[36m',
    bold: '\x1b[1m',
    dim: '\x1b[2m',
};

const c = (color, text) => `${COLORS[color]}${text}${COLORS.reset}`;

/**
 * Log a single test result
 *
 * @param {object} params
 * @param {string}  params.suiteName   - Group name (e.g. 'FAQ Flow')
 * @param {string}  params.testName    - Specific test name
 * @param {string}  params.input       - Message sent
 * @param {string}  params.expected    - Description of expected outcome
 * @param {string}  params.actual      - What the bot actually replied
 * @param {boolean} params.passed      - Did the test pass?
 * @param {string}  [params.error]     - Error details if any
 */
function logResult({ suiteName, testName, input, expected, actual, passed, error }) {
    const result = { suiteName, testName, input, expected, actual, passed, error, timestamp: new Date().toISOString() };
    results.push(result);

    const icon = passed ? c('green', '✅ PASS') : c('red', '❌ FAIL');
    const name = `${c('dim', suiteName + ' ›')} ${testName}`;

    console.log(`  ${icon}  ${name}`);

    if (!passed) {
        console.log(`         ${c('dim', 'Input:   ')} ${input}`);
        console.log(`         ${c('dim', 'Expected:')} ${expected}`);
        console.log(`         ${c('dim', 'Actual:  ')} ${c('yellow', actual || '(empty)')}`);
        if (error) console.log(`         ${c('red', 'Error:   ')} ${error}`);
    }
}

/**
 * Print suite header
 */
function logSuite(name) {
    console.log(`\n${c('cyan', c('bold', `▶ ${name}`))}`);
}

/**
 * Print final coverage report
 */
function printReport() {
    const total = results.length;
    const passed = results.filter(r => r.passed).length;
    const failed = total - passed;
    const pct = total > 0 ? Math.round((passed / total) * 100) : 0;

    const bar = buildBar(pct);

    console.log('\n' + '═'.repeat(55));
    console.log(c('bold', ' 📊 TEST COVERAGE REPORT'));
    console.log('═'.repeat(55));
    console.log(` Total Tests : ${c('bold', total)}`);
    console.log(` ${c('green', '✅ Passed')}    : ${c('green', c('bold', passed))}`);
    console.log(` ${c('red', '❌ Failed')}    : ${c('red', c('bold', failed))}`);
    console.log(` Coverage    : ${bar} ${pct}%`);
    console.log('═'.repeat(55));

    if (failed > 0) {
        console.log(c('red', c('bold', '\n Failed Tests:')));
        results.filter(r => !r.passed).forEach(r => {
            console.log(c('red', `  • [${r.suiteName}] ${r.testName}`));
            console.log(`    Input:    ${r.input}`);
            console.log(`    Expected: ${r.expected}`);
            console.log(`    Actual:   ${r.actual || '(empty)'}`);
        });
    } else {
        console.log(c('green', '\n All tests passed! 🎉'));
    }

    console.log('');
    return { total, passed, failed, pct };
}

function buildBar(pct) {
    const filled = Math.round(pct / 5);
    const empty = 20 - filled;
    const bar = '█'.repeat(filled) + '░'.repeat(empty);
    if (pct === 100) return c('green', bar);
    if (pct >= 70) return c('yellow', bar);
    return c('red', bar);
}

/**
 * Get all raw results (for programmatic use)
 */
function getResults() {
    return results;
}

/**
 * Reset results (between test suite runs)
 */
function resetResults() {
    results.length = 0;
}

module.exports = { logResult, logSuite, printReport, getResults, resetResults };
