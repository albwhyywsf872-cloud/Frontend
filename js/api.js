(() => {
    const API_BASE_URL = BloodConfig.API_URL;
    const AUTH_KEY = "bloodBuddiesAuth";

    const bloodTypes = {
        "A+": 0,
        "A-": 1,
        "B+": 2,
        "B-": 3,
        "AB+": 4,
        "AB-": 5,
        "O+": 6,
        "O-": 7
    };
    const bloodTypeLabels = Object.fromEntries(Object.entries(bloodTypes).map(([label, value]) => [value, label]));
    const roleLabels = ["Admin", "Donor", "Receiver"];
    const requestStatusLabels = ["Pending", "Approved", "Rejected", "Completed"];
    const donationStatusLabels = ["Pending", "Approved", "Rejected"];
    const donationTypeLabels = ["Whole Blood", "Plasma"];

    function getAuth() { return BloodAuth.getAuth(); }
    function saveAuth(auth) { BloodAuth.saveAuth(auth); }
    function clearAuth() { BloodAuth.logout(false); }

    function authToken() {
        return getAuth()?.token || "";
    }

    function escapeHtml(value) {
        return String(value ?? "").replace(/[&<>"']/g, (char) => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[char]));
    }

    function safeImageUrl(value, fallback) {
        const url = String(value || "").trim();
        if (!url) return fallback;
        if (/^(https?:\/\/|images\/|\/images\/)/i.test(url)) return url;
        return fallback;
    }

    function currentPageTarget() {
        return `${location.pathname.split("/").pop() || "index.html"}${location.search || ""}`;
    }

    function safeNextTarget(value, role) {
        if (role === "Admin") return "admin/dashboard.html";
        const next = String(value || "").trim();
        if (!next || next.startsWith("http:") || next.startsWith("https:") || next.startsWith("//") || next.includes("admin/")) {
            return "profile.html";
        }
        return next;
    }

    function decodeJwt(token) { return BloodAuth.decodeJwt(token); }

    async function apiRequest(path, options = {}) {
        const fullUrl = `${API_BASE_URL}${path}`;
        const method = options.method || "GET";

        const headers = new Headers(options.headers || {});
        const hasBody = options.body !== undefined && options.body !== null;

        if (options.auth !== false) {
            const token = authToken();
            if (token) {
                headers.set("Authorization", `Bearer ${token}`);
            } else {
                BloodLog.warn("No auth token available");
            }
        }

        let body = options.body;
        if (hasBody && !(body instanceof FormData)) {
            headers.set("Content-Type", "application/json");
            body = JSON.stringify(body);
        }

        // Log request in debug mode
        BloodLog.log(`${method} ${fullUrl}`);

        let response;
        try {
            response = await fetch(fullUrl, { method, headers, body });
        } catch (networkErr) {
            BloodLog.error("Network error", networkErr);
            throw new Error("Unable to connect to the server. Please check your internet connection.");
        }

        const contentType = response.headers.get("content-type") || "";
        let data;
        try {
            data = contentType.includes("application/json") ? await response.json() : await response.text();
        } catch {
            data = null;
        }

        BloodLog.log(`${method} ${path} → ${response.status}`);

        if (!response.ok) {
            if (response.status === 401) {
                BloodLog.error("Unauthorized — redirecting to login.");
                clearAuth();
                if (location.pathname.includes("/admin/")) {
                    location.href = "../login.html";
                    return;
                }
            }
            if (response.status === 403) {
                throw new Error("Forbidden: You don't have permission for this action.");
            }
            if (response.status === 404) {
                BloodLog.error("404 Not Found:", fullUrl);
                throw new Error("The requested information was not found.");
            }
            const message = typeof data === "object" && data?.message
                ? data.message
                : typeof data === "string" && data.length > 0 && data.length < 300
                    ? data
                    : "Request failed (HTTP " + response.status + ")";
            throw new Error(message);
        }

        return data;
    }

    const api = {
        register: (payload) => apiRequest("/auth/register", { method: "POST", body: payload, auth: false }),
        login: (payload) => apiRequest("/auth/login", { method: "POST", body: payload, auth: false }),
        forgotPassword: (payload) => apiRequest("/auth/forgot-password", { method: "POST", body: payload, auth: false }),
        resetPassword: (payload) => apiRequest("/auth/reset-password", { method: "POST", body: payload, auth: false }),
        changePassword: (payload) => apiRequest("/auth/change-password", { method: "POST", body: payload }),
        profile: () => apiRequest("/profile"),
        updateProfile: (payload) => apiRequest("/profile", { method: "PUT", body: payload }),
        uploadImage: (file) => {
            const data = new FormData();
            data.append("file", file);
            return apiRequest("/upload/image", { method: "POST", body: data });
        },
        campaigns: () => apiRequest("/campaigns"),
        blog: () => apiRequest("/blog"),
        blogPost: (id) => apiRequest(`/blog/${encodeURIComponent(id)}`),
        comment: (payload) => apiRequest("/blog/comment", { method: "POST", body: payload }),
        notifications: () => apiRequest("/notifications/my"),
        readNotification: (id) => apiRequest(`/notifications/${encodeURIComponent(id)}/read`, { method: "PUT" }),
        donate: (payload) => apiRequest("/donor/donate", { method: "POST", body: payload }),
        donorHistory: () => apiRequest("/donor/history"),
        requestBlood: (payload) => apiRequest("/receiver/request", { method: "POST", body: payload }),
        myRequests: () => apiRequest("/receiver/my-requests"),
        // ── Admin endpoints ──
        adminDashboard: () => apiRequest("/AdminDashboard"),
        adminUsers: () => apiRequest("/AdminUsers"),
        adminDisableUser: (id) => apiRequest(`/AdminUsers/${encodeURIComponent(id)}/disable`, { method: "PUT" }),
        adminEnableUser: (id) => apiRequest(`/AdminUsers/${encodeURIComponent(id)}/enable`, { method: "PUT" }),
        adminChangeRole: (payload) => apiRequest("/AdminUsers/change-role", { method: "PUT", body: payload }),
        adminDeleteUser: (id) => apiRequest(`/AdminUsers/${encodeURIComponent(id)}`, { method: "DELETE" }),
        adminBloodRequests: () => apiRequest("/AdminBloodRequests"),
        adminUpdateBloodRequestStatus: (id, status) => apiRequest(`/AdminBloodRequests/${encodeURIComponent(id)}/status`, { method: "PUT", body: { status } }),
        adminDeleteBloodRequest: (id) => apiRequest(`/AdminBloodRequests/${encodeURIComponent(id)}`, { method: "DELETE" }),
        adminDonations: () => apiRequest("/AdminDonations"),
        adminApproveDonation: (id) => apiRequest(`/AdminDonations/${encodeURIComponent(id)}/approve`, { method: "PUT" }),
        adminRejectDonation: (id) => apiRequest(`/AdminDonations/${encodeURIComponent(id)}/reject`, { method: "PUT" }),
        adminCampaigns: () => apiRequest("/AdminCampaigns"),
        adminCreateCampaign: (payload) => apiRequest("/AdminCampaigns", { method: "POST", body: payload }),
        adminUpdateCampaign: (id, payload) => apiRequest(`/AdminCampaigns/${encodeURIComponent(id)}`, { method: "PUT", body: payload }),
        adminToggleCampaign: (id) => apiRequest(`/AdminCampaigns/${encodeURIComponent(id)}/toggle`, { method: "PUT" }),
        adminDeleteCampaign: (id) => apiRequest(`/AdminCampaigns/${encodeURIComponent(id)}`, { method: "DELETE" }),
        adminBlog: () => apiRequest("/Blog/admin"),
        adminCreateBlog: (payload) => apiRequest("/Blog/admin", { method: "POST", body: payload }),
        adminUpdateBlog: (id, payload) => apiRequest(`/Blog/admin/${encodeURIComponent(id)}`, { method: "PUT", body: payload }),
        adminDeleteBlog: (id) => apiRequest(`/Blog/admin/${encodeURIComponent(id)}`, { method: "DELETE" }),
        adminDeleteComment: (id) => apiRequest(`/Blog/comment/${encodeURIComponent(id)}`, { method: "DELETE" }),
        adminNotifyGlobal: (payload) => apiRequest("/AdminNotification/global", { method: "POST", body: payload }),
        adminNotifyUser: (payload) => apiRequest("/AdminNotification/user", { method: "POST", body: payload }),
        adminNotifyBloodType: (payload) => apiRequest("/AdminNotification/bloodtype", { method: "POST", body: payload })
    };

    function setButtonLoading(button, loading, text) {
        if (!button) return;
        if (loading) {
            button.dataset.originalText = button.innerHTML;
            button.disabled = true;
            button.innerHTML = text || "Please wait...";
        } else {
            button.disabled = false;
            button.innerHTML = button.dataset.originalText || button.innerHTML;
        }
    }

    function showMessage(target, message, type = "success") {
        if (!target) {
            alert(message);
            return;
        }
        let box = target.querySelector(".api-message");
        if (!box) {
            box = document.createElement("div");
            box.className = "api-message alert mt-3 mb-0";
            target.prepend(box);
        }
        box.className = `api-message alert alert-${type} mt-3 mb-0`;
        box.textContent = message;
    }

    function value(form, selector) {
        return form.querySelector(selector)?.value?.trim() || "";
    }

    function pageName() {
        return location.pathname.split("/").pop() || "index.html";
    }

    function formatDate(dateValue) {
        if (!dateValue) return "";
        const date = new Date(dateValue);
        return Number.isNaN(date.getTime()) ? dateValue : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
    }

    function excerpt(text, length = 150) {
        const plain = (text || "").replace(/<[^>]*>/g, "").trim();
        return plain.length > length ? `${plain.slice(0, length)}...` : plain;
    }

    function requireAuth(role) {
        const auth = getAuth();
        if (!auth?.token) {
            location.href = `login.html?next=${encodeURIComponent(currentPageTarget())}`;
            return null;
        }
        if (role && auth.role !== role) {
            showMessage(document.body, `This page requires a ${role} account.`, "warning");
            return null;
        }
        return auth;
    }

    function updateNavAuth() {
        const auth = getAuth();
        const user = BloodAuth.getUser();
        
        document.querySelectorAll(".navbar .d-flex.align-items-lg-center").forEach((nav) => {
            if (!auth?.token) {
                // Not logged in UI
                nav.innerHTML = `
                    <a href="login.html" class="text-dark text-decoration-none fw-semibold d-flex align-items-center me-lg-3 transition-hover">
                        <i class="fa-regular fa-circle-user fs-5 me-2 text-theme"></i> Login
                    </a>
                    <a href="signup.html" class="btn btn-outline-theme fw-bold px-4 rounded-pill">Sign Up</a>
                    <a href="contact.html" class="btn btn-theme text-white fw-bold px-4 rounded-pill shadow-sm">Contact</a>
                `;
                return;
            }

            // Logged in UI
            nav.innerHTML = `
                <a href="profile.html" class="text-dark text-decoration-none fw-semibold d-flex align-items-center me-lg-3 transition-hover">
                    <i class="fa-regular fa-circle-user fs-5 me-2 text-theme"></i> ${auth.fullName || user?.email || "Profile"}
                </a>
                ${user?.role === "Admin" ? `<a href="admin/dashboard.html" class="btn btn-outline-dark fw-bold px-4 rounded-pill me-2">Admin Panel</a>` : ""}
                <button type="button" class="btn btn-outline-theme fw-bold px-4 rounded-pill" data-logout>Logout</button>
                <a href="contact.html" class="btn btn-theme text-white fw-bold px-4 rounded-pill shadow-sm">Contact</a>
            `;
        });

        document.addEventListener("click", (event) => {
            if (!event.target.closest("[data-logout]")) return;
            BloodAuth.logout();
        });
    }

    function initLogin() {
        const form = document.querySelector("[data-api-form='login']");
        if (!form) return;

        form.addEventListener("submit", async (event) => {
            event.preventDefault();
            BloodUI.clearFormErrors(form);

            const emailInput = form.querySelector("input[type='email']");
            const passwordInput = form.querySelector("input[type='password']");
            const email = emailInput.value.trim();
            const password = passwordInput.value.trim();

            let isValid = true;
            if (!BloodValidation.isValidEmail(email)) {
                BloodUI.showInputError(emailInput, "Please enter a valid email address.");
                isValid = false;
            }
            if (!BloodValidation.isRequired(password, 1)) {
                BloodUI.showInputError(passwordInput, "Password is required.");
                isValid = false;
            }

            if (!isValid) return;

            const button = form.querySelector("button[type='submit']");
            BloodUI.setBtnLoading(button, true, "Logging in...");
            try {
                const auth = await api.login({ email, password });
                saveAuth(auth);
                BloodUI.showAlert("Login successful! Redirecting...", "success");
                setTimeout(() => {
                    window.location.href = BloodRouter.getPostLoginTarget();
                }, 800);
            } catch (error) {
                BloodUI.showAlert(error.message, "danger");
            } finally {
                BloodUI.setBtnLoading(button, false);
            }
        });
    }

    function initForgotPassword() {
        const form = document.querySelector("[data-api-form='forgot-password']");
        if (!form) return;

        form.addEventListener("submit", async (event) => {
            event.preventDefault();
            BloodUI.clearFormErrors(form);

            const emailInput = form.querySelector("input[type='email']");
            const email = emailInput.value.trim();

            if (!BloodValidation.isValidEmail(email)) {
                BloodUI.showInputError(emailInput, "Please enter a valid email address.");
                return;
            }

            const button = form.querySelector("button[type='submit']");
            BloodUI.setBtnLoading(button, true, "Sending link...");
            try {
                await api.forgotPassword({ email });
                BloodUI.showAlert("If this email exists, a reset link has been sent.", "success");
                form.reset();
            } catch (error) {
                BloodUI.showAlert(error.message, "danger");
            } finally {
                BloodUI.setBtnLoading(button, false);
            }
        });
    }

    function initSignup() {
        const form = document.querySelector("[data-api-form='register']");
        if (!form) return;

        form.addEventListener("submit", async (event) => {
            event.preventDefault();
            BloodUI.clearFormErrors(form);

            const nameInput = form.querySelector("#registerFullName");
            const emailInput = form.querySelector("#registerEmail");
            const phoneInput = form.querySelector("#registerPhone");
            const passwordInput = form.querySelector("#registerPassword");
            const confirmInput = form.querySelector("#registerConfirmPassword");
            const bloodInput = form.querySelector("#registerBloodType");
            
            const fullName = nameInput.value.trim();
            const email = emailInput.value.trim();
            const phone = phoneInput.value.trim();
            const password = passwordInput.value;
            const confirmPassword = confirmInput.value;
            const bloodType = bloodInput.value;

            let isValid = true;
            if (!BloodValidation.isRequired(fullName, 3)) {
                BloodUI.showInputError(nameInput, "Full name must be at least 3 characters.");
                isValid = false;
            }
            if (!BloodValidation.isValidEmail(email)) {
                BloodUI.showInputError(emailInput, "Please enter a valid email.");
                isValid = false;
            }
            if (!BloodValidation.isValidPhone(phone)) {
                BloodUI.showInputError(phoneInput, "Please enter a valid phone number.");
                isValid = false;
            }
            const pwdVal = BloodValidation.validatePassword(password);
            if (!pwdVal.isValid) {
                BloodUI.showInputError(passwordInput, pwdVal.message);
                isValid = false;
            }
            if (password !== confirmPassword) {
                BloodUI.showInputError(confirmInput, "Passwords do not match.");
                isValid = false;
            }
            if (!bloodType) {
                BloodUI.showInputError(bloodInput, "Please select your blood group.");
                isValid = false;
            }

            if (!isValid) return;

            const button = form.querySelector("button[type='submit']");
            BloodUI.setBtnLoading(button, true, "Creating account...");
            try {
                const auth = await api.register({
                    fullName,
                    email,
                    password,
                    phoneNumber: phone,
                    bloodType: bloodTypes[bloodType],
                    role: Number(value(form, "#registerRole") || 1)
                });
                saveAuth(auth);
                BloodUI.showAlert("Account created successfully! Redirecting...", "success");
                setTimeout(() => location.href = "profile.html", 800);
            } catch (error) {
                BloodUI.showAlert(error.message, "danger");
            } finally {
                BloodUI.setBtnLoading(button, false);
            }
        });
    }

    function initProfile() {
        if (pageName() !== "profile.html") return;
        const auth = requireAuth();
        if (!auth) return;

        const summaryName = document.querySelector(".profile-card h3");
        const summaryText = document.querySelector(".profile-card p");
        const avatar = document.querySelector(".profile-img-container img");
        const contactInputs = document.querySelectorAll("#info input");
        const stats = document.querySelectorAll(".stats-box h4");
        const historyBody = document.querySelector("#history tbody");

        document.getElementById("logout-tab")?.addEventListener("click", () => {
            clearAuth();
            location.href = "login.html";
        });

        api.profile().then(async (profile) => {
            if (summaryName) summaryName.textContent = profile.fullName || auth.fullName || "User";
            if (summaryText) summaryText.innerHTML = `${roleLabels[profile.role] || auth.role || "Member"} | Blood Type: <span class="fw-bold text-theme">${bloodTypeLabels[profile.bloodType] || "-"}</span>`;
            if (avatar && profile.profilePicture) avatar.src = profile.profilePicture;
            if (contactInputs[0]) contactInputs[0].value = profile.fullName || "";
            if (contactInputs[1]) contactInputs[1].value = profile.email || "";
            if (contactInputs[2]) contactInputs[2].value = profile.phoneNumber || "";
            if (contactInputs[3]) contactInputs[3].value = formatDate(profile.createdAt);

            if (profile.role === 1) {
                const history = await api.donorHistory().catch(() => []);
                if (stats[0]) stats[0].textContent = history.length;
                if (stats[1]) stats[1].textContent = history.some((item) => item.status === 0) ? "Pending" : "Ready";
                if (stats[2]) stats[2].textContent = `${history.filter((item) => item.status === 1).length}+`;
                if (historyBody) renderDonationHistory(historyBody, history);
            } else if (profile.role === 2) {
                const requests = await api.myRequests().catch(() => []);
                if (stats[0]) stats[0].textContent = requests.length;
                if (stats[1]) stats[1].textContent = requests.filter((item) => item.status === 0).length;
                if (stats[2]) stats[2].textContent = requests.filter((item) => item.isUrgent).length;
                if (historyBody) renderRequestHistory(historyBody, requests);
            }
        }).catch((error) => {
            showMessage(document.querySelector("#info") || document.body, error.message, "danger");
        });
    }

    function initPasswordResetRequest() {
        const form = document.querySelector("[data-api-form='password-reset-request']");
        if (!form) return;

        form.addEventListener("submit", async (event) => {
            event.preventDefault();
            if (!requireAuth()) return;

            const button = form.querySelector("button[type='submit']");
            setButtonLoading(button, true, "Sending...");
            try {
                const profile = await api.profile();
                await api.forgotPassword({ email: profile.email });
                showMessage(form, "Reset link sent. Open your email and use the link to set a new password.", "success");
            } catch (error) {
                showMessage(form, error.message, "danger");
            } finally {
                setButtonLoading(button, false);
            }
        });
    }

    function initResetPassword() {
        const form = document.querySelector("[data-api-form='reset-password']");
        if (!form) return;

        const params = new URLSearchParams(location.search);
        const email = params.get("email") || "";
        const token = params.get("token") || "";
        
        const emailInput = form.querySelector("#resetEmail");
        if (emailInput && email) emailInput.value = email;

        if (!token) {
            BloodUI.showAlert("Reset token is missing. Please use the link sent to your email.", "warning");
        }

        form.addEventListener("submit", async (event) => {
            event.preventDefault();
            BloodUI.clearFormErrors(form);

            const passwordInput = form.querySelector("#resetNewPassword");
            const confirmInput = form.querySelector("#resetConfirmPassword");
            const password = passwordInput.value;
            const confirmPassword = confirmInput.value;

            let isValid = true;
            const pwdVal = BloodValidation.validatePassword(password);
            if (!pwdVal.isValid) {
                BloodUI.showInputError(passwordInput, pwdVal.message);
                isValid = false;
            }
            if (password !== confirmPassword) {
                BloodUI.showInputError(confirmInput, "Passwords do not match.");
                isValid = false;
            }

            if (!isValid) return;

            const button = form.querySelector("button[type='submit']");
            BloodUI.setBtnLoading(button, true, "Resetting...");
            try {
                await api.resetPassword({
                    email: emailInput.value.trim(),
                    token,
                    newPassword: password
                });
                BloodAuth.logout(false);
                BloodUI.showAlert("Password changed successfully. You can login now.", "success");
                setTimeout(() => location.href = "login.html", 2000);
            } catch (error) {
                BloodUI.showAlert(error.message, "danger");
            } finally {
                BloodUI.setBtnLoading(button, false);
            }
        });
    }

    function initChangePassword() {
        const form = document.querySelector("[data-api-form='change-password']");
        if (!form) return;

        form.addEventListener("submit", async (event) => {
            event.preventDefault();
            BloodUI.clearFormErrors(form);

            const currentInput = form.querySelector("#currentPassword");
            const newInput = form.querySelector("#newPassword");
            const confirmInput = form.querySelector("#confirmNewPassword");
            
            const currentPassword = currentInput.value;
            const newPassword = newInput.value;
            const confirmPassword = confirmInput.value;

            let isValid = true;
            if (!BloodValidation.isRequired(currentPassword)) {
                BloodUI.showInputError(currentInput, "Current password is required.");
                isValid = false;
            }
            const pwdVal = BloodValidation.validatePassword(newPassword);
            if (!pwdVal.isValid) {
                BloodUI.showInputError(newInput, pwdVal.message);
                isValid = false;
            }
            if (newPassword === currentPassword) {
                BloodUI.showInputError(newInput, "New password must be different from current password.");
                isValid = false;
            }
            if (newPassword !== confirmPassword) {
                BloodUI.showInputError(confirmInput, "Passwords do not match.");
                isValid = false;
            }

            if (!isValid) return;

            const button = form.querySelector("button[type='submit']");
            BloodUI.setBtnLoading(button, true, "Updating...");
            try {
                // If backend endpoint is missing, we might get a 404
                await api.changePassword({ currentPassword, newPassword });
                BloodUI.showAlert("Password updated successfully.", "success");
                form.reset();
            } catch (error) {
                BloodUI.showAlert(error.message, "danger");
            } finally {
                BloodUI.setBtnLoading(button, false);
            }
        });
    }

    function renderDonationHistory(container, history) {
        if (!history.length) {
            container.innerHTML = `<tr><td colspan="5" class="text-center text-muted py-4">No donations yet.</td></tr>`;
            return;
        }
        container.innerHTML = history.map((item, index) => `
            <tr>
                <th scope="row">${index + 1}</th>
                <td>${formatDate(item.donationDate)}</td>
                <td>${donationTypeLabels[item.type] || "Donation"}</td>
                <td>${bloodTypeLabels[item.bloodType] || "-"}</td>
                <td><span class="badge bg-${item.status === 1 ? "success" : item.status === 2 ? "danger" : "warning"}">${donationStatusLabels[item.status] || "Pending"}</span></td>
            </tr>
        `).join("");
    }

    function renderRequestHistory(container, requests) {
        if (!requests.length) {
            container.innerHTML = `<tr><td colspan="5" class="text-center text-muted py-4">No blood requests yet.</td></tr>`;
            return;
        }
        container.innerHTML = requests.map((item, index) => `
            <tr>
                <th scope="row">${index + 1}</th>
                <td>${formatDate(item.createdAt)}</td>
                <td>${bloodTypeLabels[item.bloodType] || "-"} (${Number(item.quantity) || 0} units)</td>
                <td>${escapeHtml(item.hospitalName)}, ${escapeHtml(item.city)}</td>
                <td><span class="badge bg-${item.status === 1 ? "success" : item.status === 2 ? "danger" : item.status === 3 ? "secondary" : "warning"}">${requestStatusLabels[item.status] || "Pending"}</span></td>
            </tr>
        `).join("");
    }

    function initBloodRequest() {
        const form = document.querySelector("[data-api-form='blood-request']");
        if (!form) return;
        form.addEventListener("submit", async (event) => {
            event.preventDefault();
            if (!requireAuth("Receiver")) return;
            const fields = form.querySelectorAll("input, select, textarea");
            const button = form.querySelector("button[type='submit']");
            setButtonLoading(button, true, "Submitting...");
            try {
                await api.requestBlood({
                    bloodType: bloodTypes[fields[1].value],
                    quantity: Number(fields[4].value),
                    hospitalName: fields[3].value.trim(),
                    city: fields[2].value.trim(),
                    isUrgent: true
                });
                showMessage(form, "Blood request submitted successfully.", "success");
                form.reset();
            } catch (error) {
                showMessage(form, error.message, "danger");
            } finally {
                setButtonLoading(button, false);
            }
        });
    }

    function initDonate() {
        const form = document.querySelector("[data-api-form='donate']");
        if (!form) return;
        form.addEventListener("submit", async (event) => {
            event.preventDefault();
            if (!requireAuth("Donor")) return;
            const fields = form.querySelectorAll("input, select, textarea");
            const button = form.querySelector("button[type='submit']");
            setButtonLoading(button, true, "Submitting...");
            try {
                await api.donate({
                    bloodType: bloodTypes[fields[2].value],
                    type: 0,
                    donationDate: fields[4].value ? new Date(fields[4].value).toISOString() : new Date().toISOString()
                });
                showMessage(form, "Donation submitted and waiting for admin approval.", "success");
                form.reset();
            } catch (error) {
                showMessage(form, error.message, "danger");
            } finally {
                setButtonLoading(button, false);
            }
        });
    }

    function initCampaigns() {
        const grid = document.querySelector("[data-campaigns-list]");
        if (!grid) return;
        if (!getAuth()?.token) {
            requireAuth();
            return;
        }
        grid.innerHTML = `<div class="col-12 text-center text-muted py-5">Loading campaigns...</div>`;
        api.campaigns().then((campaigns) => {
            if (!campaigns.length) {
                grid.innerHTML = `<div class="col-12 text-center text-muted py-5">No active campaigns right now.</div>`;
                return;
            }
            grid.innerHTML = campaigns.map((campaign, index) => `
                <div class="col-lg-6" data-aos="fade-up" data-aos-delay="${(index + 1) * 100}">
                    <div class="card campaign-card h-100 border-0 shadow-sm flex-row overflow-hidden">
                        <div class="col-4">
                            <img src="${safeImageUrl(campaign.imageUrl, "images/event_1.jpg")}" class="img-fluid h-100 w-100 object-fit-cover" alt="${escapeHtml(campaign.title || "Campaign")}">
                        </div>
                        <div class="col-8">
                            <div class="card-body h-100 d-flex flex-column justify-content-center">
                                <div class="text-theme small fw-bold mb-1"><i class="fa-regular fa-calendar me-1"></i> ${formatDate(campaign.startDate)}</div>
                                <h5 class="card-title fw-bold"><a href="campaign-single.html?id=${encodeURIComponent(campaign.id)}" class="text-decoration-none text-dark">${escapeHtml(campaign.title || "Blood Donation Campaign")}</a></h5>
                                <p class="card-text text-muted small mb-2">${escapeHtml(excerpt(campaign.description, 110))}</p>
                                <div class="d-flex justify-content-between text-secondary small fw-bold mt-auto">
                                    <span><i class="fa-regular fa-clock text-theme"></i> ${formatDate(campaign.endDate)}</span>
                                    <span><i class="fa-solid fa-location-dot text-theme"></i> ${escapeHtml(campaign.location)}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `).join("");
        }).catch((error) => {
            grid.innerHTML = `<div class="col-12 text-center text-danger py-5">${escapeHtml(error.message)}</div>`;
        });
    }

    function initBlogList() {
        const list = document.querySelector("[data-blog-list]");
        if (!list) return;
        if (!getAuth()?.token) {
            requireAuth();
            return;
        }
        list.innerHTML = `<div class="text-center text-muted py-5">Loading posts...</div>`;
        api.blog().then((posts) => {
            if (!posts.length) {
                list.innerHTML = `<div class="text-center text-muted py-5">No blog posts yet.</div>`;
                return;
            }
            list.innerHTML = posts.map((post, index) => `
                <div class="card border-0 shadow-sm mb-4" data-aos="fade-up" data-aos-delay="${index * 100}">
                    <div class="position-relative">
                        <img src="${safeImageUrl(post.imageUrl, "images/blog_1.jpg")}" class="card-img-top object-fit-cover" style="height: 400px;" alt="${escapeHtml(post.title || "Blog Post")}">
                        <div class="position-absolute bottom-0 start-0 bg-theme text-white px-3 py-2 fw-bold">
                            <i class="fa-regular fa-calendar me-2"></i> ${formatDate(post.createdAt)}
                        </div>
                    </div>
                    <div class="card-body p-4">
                        <div class="text-muted small mb-2">
                            <span class="me-3"><i class="fa-solid fa-user text-theme me-1"></i> Blood Buddies</span>
                            <span><i class="fa-solid fa-comments text-theme me-1"></i> ${post.comments?.length || 0}</span>
                        </div>
                        <h3 class="card-title fw-bold mb-3"><a href="blog-single.html?id=${encodeURIComponent(post.id)}" class="text-dark text-decoration-none">${escapeHtml(post.title || "Blog Post")}</a></h3>
                        <p class="card-text text-muted">${escapeHtml(excerpt(post.content))}</p>
                        <a href="blog-single.html?id=${encodeURIComponent(post.id)}" class="btn btn-outline-danger mt-2">Read More <i class="fa-solid fa-arrow-right ms-2"></i></a>
                    </div>
                </div>
            `).join("");
        }).catch((error) => {
            list.innerHTML = `<div class="text-danger py-5">${escapeHtml(error.message)}</div>`;
        });
    }

    function initBlogPost() {
        const article = document.querySelector("[data-blog-post]");
        if (!article) return;
        if (!getAuth()?.token) {
            requireAuth();
            return;
        }
        const id = new URLSearchParams(location.search).get("id") || "1";
        const commentsBox = document.querySelector("[data-blog-comments]");
        const form = document.querySelector("[data-api-form='blog-comment']");

        api.blogPost(id).then((post) => {
            article.innerHTML = `
                <div class="mb-4 rounded overflow-hidden shadow-sm">
                    <img src="${safeImageUrl(post.imageUrl, "images/blog_3.jpg")}" class="img-fluid w-100" alt="${escapeHtml(post.title || "Post Image")}">
                </div>
                <h2 class="fw-bold mb-3">${escapeHtml(post.title || "Blog Details")}</h2>
                <div class="d-flex flex-wrap gap-3 text-muted small mb-4 border-bottom pb-3">
                    <span><i class="fa-solid fa-user text-theme me-1"></i> Blood Buddies</span>
                    <span><i class="fa-regular fa-calendar text-theme me-1"></i> ${formatDate(post.createdAt)}</span>
                </div>
                <div class="article-content text-muted">${escapeHtml(post.content).replace(/\n/g, "<br>")}</div>
            `;
            renderComments(commentsBox, post.comments || []);
        }).catch((error) => {
            article.innerHTML = `<div class="text-danger py-5">${escapeHtml(error.message)}</div>`;
        });

        form?.addEventListener("submit", async (event) => {
            event.preventDefault();
            if (!requireAuth()) return;
            const button = form.querySelector("button[type='submit']");
            setButtonLoading(button, true, "Posting...");
            try {
                await api.comment({
                    blogPostId: Number(id),
                    content: value(form, "textarea")
                });
                showMessage(form, "Comment posted successfully.", "success");
                form.reset();
                const post = await api.blogPost(id);
                renderComments(commentsBox, post.comments || []);
            } catch (error) {
                showMessage(form, error.message, "danger");
            } finally {
                setButtonLoading(button, false);
            }
        });
    }

    function renderComments(container, comments) {
        if (!container) return;
        container.innerHTML = `
            <h4 class="fw-bold mb-4">${comments.length} Comments</h4>
            ${comments.length ? comments.map((comment) => `
                <div class="d-flex mb-4">
                    <img src="images/user_1.jpg" class="rounded-circle me-3" width="60" height="60" alt="User">
                    <div>
                        <h6 class="fw-bold mb-1">${escapeHtml(comment.userName || "User")}</h6>
                        <small class="text-muted d-block mb-2">${formatDate(comment.createdAt)}</small>
                        <p class="small text-muted mb-1">${escapeHtml(comment.content)}</p>
                    </div>
                </div>
            `).join("") : `<p class="text-muted">No comments yet.</p>`}
        `;
    }

    window.BloodApi = { api, getAuth, saveAuth, clearAuth, bloodTypes, bloodTypeLabels };

    document.addEventListener("DOMContentLoaded", () => {
        updateNavAuth();
        initLogin();
        initSignup();
        initProfile();
        initForgotPassword();
        initResetPassword();
        initChangePassword();
        initBloodRequest();
        initDonate();
        initCampaigns();
        initBlogList();
        initBlogPost();
    });
})();
