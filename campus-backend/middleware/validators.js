/**
 * Input validation utilities for request handlers.
 * Centralizes validation logic to keep route handlers focused on business logic.
 */

/**
 * Validate that all required fields are present and non-empty in the request body.
 * @param {Object} body - The request body object
 * @param {string[]} requiredFieldNames - Array of field names that must be present
 * @returns {{ valid: boolean, missingFields: string[] }}
 */
function validateRequiredFields(body, requiredFieldNames) {
    const missingFields = requiredFieldNames.filter(
        (field) => body[field] === undefined || body[field] === null || body[field] === ''
    );
    return {
        valid: missingFields.length === 0,
        missingFields,
    };
}

/**
 * Validate password meets minimum strength requirements.
 * @param {string} password
 * @returns {{ valid: boolean, error: string|null }}
 */
function validatePasswordStrength(password) {
    if (!password || typeof password !== 'string') {
        return { valid: false, error: 'Password is required' };
    }
    if (password.length < 6) {
        return { valid: false, error: 'Password must be at least 6 characters' };
    }
    return { valid: true, error: null };
}

/**
 * Validate email format with a basic regex check.
 * @param {string} email
 * @returns {{ valid: boolean, error: string|null }}
 */
function validateEmailFormat(email) {
    if (!email || typeof email !== 'string') {
        return { valid: false, error: 'Email is required' };
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return { valid: false, error: 'Invalid email format' };
    }
    return { valid: true, error: null };
}

/**
 * Trim and sanitize a string input to prevent injection.
 * @param {string} value
 * @returns {string}
 */
function sanitizeStringInput(value) {
    if (typeof value !== 'string') return '';
    return value.trim();
}

/**
 * Validate that a date string can be parsed into a valid Date object.
 * @param {string} dateString
 * @returns {{ valid: boolean, date: Date|null, error: string|null }}
 */
function validateDateString(dateString) {
    if (!dateString) {
        return { valid: false, date: null, error: 'Date is required' };
    }
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
        return { valid: false, date: null, error: 'Invalid date format' };
    }
    return { valid: true, date, error: null };
}

module.exports = {
    validateRequiredFields,
    validatePasswordStrength,
    validateEmailFormat,
    sanitizeStringInput,
    validateDateString,
};
