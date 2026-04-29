/**
 * Global Routing & Guards
 */
const BloodRouter = {
    /**
     * Check permissions and redirect if necessary
     */
    guard: function() {
        const path = window.location.pathname;
        const loggedIn = BloodAuth.isLoggedIn();
        const user = BloodAuth.getUser();

        BloodLog.log(`Guarding path: ${path} | LoggedIn: ${loggedIn} | Role: ${user?.role || 'Guest'}`);

        // 1. Dashboard Protection
        if (path.includes("/admin/")) {
            if (!loggedIn) {
                BloodLog.warn("Unauthorized access to admin, redirecting to login");
                window.location.href = (path.includes("/admin/") ? "../" : "") + "login.html?next=" + encodeURIComponent(path);
                return;
            }
            if (String(user?.role).toLowerCase() !== "admin") {
                BloodLog.warn("Non-admin access to admin, redirecting to home");
                window.location.href = (path.includes("/admin/") ? "../" : "") + "index.html";
                return;
            }
        }

        // 2. Auth Page Protection (Login/Signup)
        if (path.includes("login.html") || path.includes("signup.html")) {
            if (loggedIn) {
                BloodLog.log("User already logged in, redirecting from auth page");
                if (user.role === "Admin") {
                    window.location.href = "admin/dashboard.html";
                } else {
                    window.location.href = "index.html";
                }
            }
        }
    },

    /**
     * Get redirect target after login
     */
    getPostLoginTarget: function() {
        const params = new URLSearchParams(window.location.search);
        const next = params.get("next");
        if (next) return next;

        const user = BloodAuth.getUser();
        return (user?.role === "Admin") ? "admin/dashboard.html" : "index.html";
    }
};

// Run guard immediately
BloodRouter.guard();

window.BloodRouter = BloodRouter;
