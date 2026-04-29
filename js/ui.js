/**
 * UI & UX Helpers
 */
const BloodUI = {
    /**
     * Show inline error for a specific input
     * @param {HTMLElement} input 
     * @param {string} message 
     */
    showInputError(input, message) {
        input.classList.add('is-invalid');
        
        // Find or create error feedback element
        let feedback = input.nextElementSibling;
        if (!feedback || !feedback.classList.contains('invalid-feedback')) {
            feedback = document.createElement('div');
            feedback.className = 'invalid-feedback';
            input.parentNode.insertBefore(feedback, input.nextSibling);
        }
        feedback.textContent = message;
    },

    /**
     * Clear error from a specific input
     * @param {HTMLElement} input 
     */
    clearInputError(input) {
        input.classList.remove('is-invalid');
        const feedback = input.nextElementSibling;
        if (feedback && feedback.classList.contains('invalid-feedback')) {
            feedback.textContent = '';
        }
    },

    /**
     * Set loading state for a button
     * @param {HTMLButtonElement} button 
     * @param {boolean} isLoading 
     * @param {string} originalText 
     */
    setBtnLoading(button, isLoading, originalText = 'Submit') {
        if (isLoading) {
            button.disabled = true;
            button.dataset.originalText = button.innerHTML;
            button.innerHTML = `<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span> Loading...`;
        } else {
            button.disabled = false;
            button.innerHTML = button.dataset.originalText || originalText;
        }
    },

    /**
     * Show a global alert message
     * @param {string} message 
     * @param {string} type - 'success', 'danger', 'warning', 'info'
     * @param {string} containerId 
     */
    showAlert(message, type = 'danger', containerId = 'alertContainer') {
        let container = document.getElementById(containerId);
        if (!container) {
            container = document.createElement('div');
            container.id = containerId;
            container.className = 'mt-3';
            // Insert before the first form if possible
            const form = document.querySelector('form');
            if (form) {
                form.parentNode.insertBefore(container, form);
            }
        }

        container.innerHTML = `
            <div class="alert alert-${type} alert-dismissible fade show border-0 shadow-sm" role="alert">
                <i class="fa-solid ${type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation'} me-2"></i>
                ${message}
                <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
            </div>
        `;
    },

    /**
     * Clear all errors in a form
     * @param {HTMLFormElement} form 
     */
    clearFormErrors(form) {
        form.querySelectorAll('.is-invalid').forEach(el => el.classList.remove('is-invalid'));
        form.querySelectorAll('.invalid-feedback').forEach(el => el.textContent = '');
        const alertContainer = document.getElementById('alertContainer');
        if (alertContainer) alertContainer.innerHTML = '';
    }
};

// Add event listener to clear errors on input
document.addEventListener('input', (e) => {
    if (e.target.classList.contains('is-invalid')) {
        BloodUI.clearInputError(e.target);
    }
});

if (typeof module !== 'undefined') {
    module.exports = BloodUI;
}
