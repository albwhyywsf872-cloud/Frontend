/**
 * Admin Authentication & Guard Module
 * Handles JWT decode, role checking, and auto-logout on 401.
 */

const AdminAuth = {
    AUTH_KEY: 'bloodBuddiesAuth',

    /**
     * Decode a JWT token and return the payload object.
     * Returns null if the token is malformed.
     */
    decodeJwt: function (token) {
        try {
            const base64Url = token.split('.')[1];
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            const jsonPayload = decodeURIComponent(
                atob(base64)
                    .split('')
                    .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
                    .join('')
            );
            return JSON.parse(jsonPayload);
        } catch (e) {
            console.error('[AdminAuth] Failed to decode JWT:', e);
            return null;
        }
    },

    /**
     * Get stored auth object from localStorage.
     */
    getAuth: function () {
        try {
            return JSON.parse(localStorage.getItem(this.AUTH_KEY) || 'null');
        } catch {
            return null;
        }
    },

    /**
     * Get just the raw token string, or empty string.
     */
    getToken: function () {
        const auth = this.getAuth();
        return auth?.token || '';
    },

    /**
     * Extract the role claim from a JWT token.
     * ASP.NET backends use the long Microsoft URI claim; simpler ones use "role".
     */
    getRoleFromToken: function (token) {
        const decoded = this.decodeJwt(token);
        if (!decoded) return null;

        // Try all common claim keys
        const role =
            decoded['role'] ||
            decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ||
            decoded['Role'] ||
            null;

        console.log('[AdminAuth] Decoded token claims:', decoded);
        console.log('[AdminAuth] Resolved role:', role);
        return role;
    },

    /**
     * Main auth guard. Call at dashboard init.
     * Returns the auth object with `role` if admin, or null (and redirects).
     */
    checkAccess: function () {
        console.log('[AdminAuth] Checking access...');

        const auth = this.getAuth();

        if (!auth || !auth.token) {
            console.warn('[AdminAuth] No token found, redirecting to login.');
            window.location.href = '../login.html?next=admin/dashboard.html';
            return null;
        }

        console.log('[AdminAuth] Token found. Length:', auth.token.length);

        const role = this.getRoleFromToken(auth.token);

        if (role !== 'Admin') {
            console.warn('[AdminAuth] Role is "' + role + '", not Admin. Blocking access.');
            alert('Access Denied: Admin privileges required. Your role: ' + (role || 'Unknown'));
            window.location.href = '../index.html';
            return null;
        }

        console.log('[AdminAuth] ✅ Admin access granted for:', auth.fullName || auth.email || 'Admin');
        return { ...auth, role };
    },

    /**
     * Clear credentials and redirect to login.
     */
    logout: function () {
        console.log('[AdminAuth] Logging out...');
        localStorage.removeItem(this.AUTH_KEY);
        window.location.href = '../login.html';
    }
};

window.AdminAuth = AdminAuth;
