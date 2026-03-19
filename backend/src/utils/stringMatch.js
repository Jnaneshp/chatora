/**
 * String Matching Utilities
 * 
 * Provides fuzzy matching, similarity scoring, and text normalization
 * for intelligent FAQ matching without external APIs.
 */

/**
 * Normalize text for comparison:
 * - Lowercase
 * - Remove punctuation
 * - Trim whitespace
 * - Collapse multiple spaces
 * 
 * @param {string} text
 * @returns {string} normalized text
 */
function normalizeText(text) {
    return text
        .toLowerCase()
        .replace(/[^\w\s]/g, '')  // Remove punctuation
        .replace(/\s+/g, ' ')     // Collapse multiple spaces
        .trim();
}

/**
 * Calculate Levenshtein distance between two strings.
 * This measures the minimum number of single-character edits
 * (insertions, deletions, substitutions) to change one string into another.
 * 
 * @param {string} a - First string
 * @param {string} b - Second string
 * @returns {number} edit distance
 */
function levenshteinDistance(a, b) {
    const matrix = [];

    for (let i = 0; i <= b.length; i++) matrix[i] = [i];
    for (let j = 0; j <= a.length; j++) matrix[0][j] = j;

    for (let i = 1; i <= b.length; i++) {
        for (let j = 1; j <= a.length; j++) {
            if (b[i - 1] === a[j - 1]) {
                matrix[i][j] = matrix[i - 1][j - 1];
            } else {
                matrix[i][j] = Math.min(
                    matrix[i - 1][j - 1] + 1,  // substitution
                    matrix[i][j - 1] + 1,        // insertion
                    matrix[i - 1][j] + 1         // deletion
                );
            }
        }
    }

    return matrix[b.length][a.length];
}

/**
 * Calculate similarity percentage between two strings.
 * Returns a value between 0 (completely different) and 1 (identical).
 * 
 * @param {string} str1 - First string
 * @param {string} str2 - Second string
 * @returns {number} similarity score (0 to 1)
 */
function similarity(str1, str2) {
    const a = normalizeText(str1);
    const b = normalizeText(str2);

    if (a === b) return 1;
    if (a.length === 0 || b.length === 0) return 0;

    const distance = levenshteinDistance(a, b);
    const maxLen = Math.max(a.length, b.length);

    return 1 - (distance / maxLen);
}

/**
 * Check if message contains a keyword (partial match).
 * Normalizes both strings before comparing.
 * 
 * @param {string} message - Full message text
 * @param {string} keyword - Keyword to find
 * @returns {boolean}
 */
function containsKeyword(message, keyword) {
    const normalizedMsg = normalizeText(message);
    const normalizedKey = normalizeText(keyword);
    return normalizedMsg.includes(normalizedKey);
}

/**
 * Check if any word in the message fuzzy-matches a keyword.
 * Splits multi-word keywords and checks each word.
 * 
 * @param {string} message - Full message text
 * @param {string} keyword - Keyword to fuzzy match
 * @param {number} threshold - Minimum similarity (default 0.7)
 * @returns {number} best similarity score found (0 to 1)
 */
function fuzzyMatchKeyword(message, keyword, threshold = 0.7) {
    const msgWords = normalizeText(message).split(' ');
    const keyWords = normalizeText(keyword).split(' ');

    // For single-word keywords, check each message word
    if (keyWords.length === 1) {
        let bestScore = 0;
        for (const word of msgWords) {
            const score = similarity(word, keyWords[0]);
            if (score > bestScore) bestScore = score;
        }
        return bestScore;
    }

    // For multi-word keywords, use sliding window over message
    let bestScore = 0;
    for (let i = 0; i <= msgWords.length - keyWords.length; i++) {
        const window = msgWords.slice(i, i + keyWords.length).join(' ');
        const score = similarity(window, keyword);
        if (score > bestScore) bestScore = score;
    }

    // Also check overall message similarity to keyword
    const overallScore = similarity(message, keyword);
    if (overallScore > bestScore) bestScore = overallScore;

    return bestScore;
}

module.exports = {
    normalizeText,
    levenshteinDistance,
    similarity,
    containsKeyword,
    fuzzyMatchKeyword
};
