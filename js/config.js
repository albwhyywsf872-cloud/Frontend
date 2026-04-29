/**
 * Global Configuration & Production Logger
 */
const BloodConfig = {
    DEBUG: false, // Set to true for development logging
    API_URL: "https://blood-donation-api.runasp.net/api"
};

const BloodLog = {
    log(...args) {
        if (BloodConfig.DEBUG) console.log("[BloodLog]", ...args);
    },
    warn(...args) {
        if (BloodConfig.DEBUG) console.warn("[BloodLog]", ...args);
    },
    error(...args) {
        if (BloodConfig.DEBUG) console.error("[BloodLog]", ...args);
    },
    debug(...args) {
        if (BloodConfig.DEBUG) console.debug("[BloodLog]", ...args);
    }
};

window.BloodConfig = BloodConfig;
window.BloodLog = BloodLog;
