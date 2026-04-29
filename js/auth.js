/**
 * Global Authentication Helper
 */
const BloodAuth = {
    KEY: "bloodBuddiesAuth",

    /**
     * Decode JWT token
     */
    decodeJwt: function(token) {
        if (!token) return null;
        try {
            const base64Url = token.split('.')[1];
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
                return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
            }).join(''));
            const decoded = JSON.parse(jsonPayload);
            BloodLog.log("JWT Decoded:", decoded);
            return decoded;
        } catch (e) {
            BloodLog.error("JWT Decode Error", e);
            return null;
        }
    },

    /**
     * Get auth state
     */
    getAuth: function() {
        try {
            const data = localStorage.getItem(this.KEY);
            return data ? JSON.parse(data) : null;
        } catch (e) {
            return null;
        }
    },

    /**
     * Save auth state
     */
    saveAuth: function(authData) {
        localStorage.setItem(this.KEY, JSON.stringify(authData));
        BloodLog.log("Auth state saved");
    },

    /**
     * Clear auth state
     */
    logout: function(redirect = true) {
        localStorage.removeItem(this.KEY);
        BloodLog.log("Logged out");
        if (redirect) {
            window.location.href = window.location.origin + "/login.html";
        }
    },

    /**
     * Check if logged in
     */
    isLoggedIn: function() {
        const auth = this.getAuth();
        return !!(auth && auth.token);
    },

    /**
     * Get user details from token
     */
    getUser: function() {
        const auth = this.getAuth();
        if (!auth?.token) return null;
        
        const decoded = this.decodeJwt(auth.token);
        if (!decoded) return null;

        // Extract standard claims
        const role = decoded.role || 
                     decoded["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] || 
                     decoded.Role;

        return {
            userId: decoded.nameid || decoded.sub || decoded.id,
            email: decoded.email || decoded.unique_name,
            role: role,
            fullName: auth.fullName || decoded.unique_name || "User"
        };
    },

    /**
     * Check if user is admin
     */
    isAdmin: function() {
        return this.getUser()?.role === "Admin";
    }
};

window.BloodAuth = BloodAuth;
