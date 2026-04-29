/**
 * Form Validation Helpers
 */
const BloodValidation = {
    /**
     * Validate email format
     * @param {string} email 
     * @returns {boolean}
     */
    isValidEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    },

    /**
     * Validate password strength
     * Min 8 chars, 1 uppercase, 1 number
     * @param {string} password 
     * @returns {{isValid: boolean, message: string}}
     */
    validatePassword(password) {
        if (password.length < 8) {
            return { isValid: false, message: 'Password must be at least 8 characters' };
        }
        if (!/[A-Z]/.test(password)) {
            return { isValid: false, message: 'Password must contain at least one uppercase letter' };
        }
        if (!/[0-9]/.test(password)) {
            return { isValid: false, message: 'Password must contain at least one number' };
        }
        return { isValid: true, message: '' };
    },

    /**
     * Validate phone number
     * Simple check for length and digits
     * @param {string} phone 
     * @returns {boolean}
     */
    isValidPhone(phone) {
        // Basic phone regex - adjust as needed for specific region
        return /^\+?[0-9]{10,15}$/.test(phone.replace(/\s/g, ''));
    },

    /**
     * Validate required field
     * @param {string} value 
     * @param {number} minLength 
     * @returns {boolean}
     */
    isRequired(value, minLength = 1) {
        return value && value.trim().length >= minLength;
    }
};

if (typeof module !== 'undefined') {
    module.exports = BloodValidation;
}
