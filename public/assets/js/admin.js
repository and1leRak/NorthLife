// Admin dashboard client: authenticate, load listing data, and send review changes to the API.
const loginPanel = document.getElementById("login-panel");
const dashboard = document.getElementById("admin-dashboard");
const loginForm = document.getElementById("login-form");
const loginFeedback = document.getElementById("login-feedback");
const dashboardFeedback = document.getElementById("dashboard-feedback");
const logoutButton = document.getElementById("logout-button");
const listingsContainer = document.getElementById("admin-listings");
const filtersForm = document.getElementById("listing-filters");

// Use one request helper so all calls send same-origin cookies and report API errors consistently.
async function apiRequest(url, options = {}) {
    const headers = { Accept: "application/json", ...options.headers };
    if (options.body) headers["Content-Type"] = "application/json";

    const response = await fetch(url, {
        credentials: "same-origin",
        ...options,
        headers
    });
    const data = response.status === 204 ? null : await response.json().catch(() => null);

    if (!response.ok) {
        throw new Error(data?.error || `Request failed (${response.status}).`);
    }
    return data;
}

function showFeedback(element, message, isError = false) {
    element.textContent = message;
    element.classList.toggle("admin-feedback-error", isError);
    element.hidden = !message;
}

function setAuthenticated(authenticated) {
    loginPanel.hidden = authenticated;
    dashboard.hidden = !authenticated;
    logoutButton.hidden = !authenticated;
}

// Build listing cards with textContent so owner-provided text is displayed as text, not HTML.
function makeElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
}

function addDetail(list, label, value) {
    const item = document.createElement("div");
    item.append(makeElement("dt", "", label), makeElement("dd", "", value || "Not provided"));
    list.append(item);
}

function formatPrice(value) {
    return new Intl.NumberFormat("en-ZA", {
        style: "currency",
        currency: "ZAR",
        maximumFractionDigits: 0
    }).format(value);
}

function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Date unavailable";
    return new Intl.DateTimeFormat("en-ZA", {
        dateStyle: "medium",
        timeStyle: "short"
    }).format(date);
}

// Turn one API listing into a review card with editable status, notes, and delete controls.
function renderListing(listing) {
    const card = makeElement("article", "admin-listing-card");
    const heading = makeElement("div", "admin-listing-heading");
    const headingCopy = document.createElement("div");
    headingCopy.append(
        makeElement("h2", "", listing.title),
        makeElement("span", "admin-listing-reference", `#${listing.id} · Submitted ${formatDate(listing.createdAt)}`)
    );
    const details = makeElement("dl", "admin-listing-details");
    const purposeLabels = {
        sale: "For sale",
        rent: "For rent",
        student: "Student accommodation",
        commercial: "Commercial"
    };
    const propertyTypeLabels = {
        apartment: "Apartment",
        house: "House",
        townhouse: "Townhouse",
        room: "Room",
        commercial: "Commercial",
        land: "Land",
        other: "Other"
    };
    const statusLabels = {
        pending: "Pending",
        reviewing: "In review",
        listed: "Listed",
        declined: "Declined"
    };
    const badge = makeElement("span", `admin-status-badge status-${listing.status}`, statusLabels[listing.status] || listing.status);
    heading.append(headingCopy, badge);
    card.append(heading);
    addDetail(details, "Listing type", purposeLabels[listing.purpose] || listing.purpose);
    addDetail(details, "Property type", propertyTypeLabels[listing.propertyType] || listing.propertyType);
    addDetail(details, "Location", listing.location);
    addDetail(details, "Price", formatPrice(listing.price));
    addDetail(details, "Floor area", listing.sizeSqm !== null ? `${listing.sizeSqm} m²` : "Not provided");
    addDetail(details, "Bedrooms / bathrooms / parking", [
        listing.bedrooms ?? "—",
        listing.bathrooms ?? "—",
        listing.parking ?? "—"
    ].join(" / "));
    addDetail(details, "Owner", listing.ownerName);
    addDetail(details, "Phone", listing.phone);
    addDetail(details, "Email", listing.email || "Not provided");
    card.append(details, makeElement("p", "admin-listing-description", listing.description));

    const controls = makeElement("div", "admin-card-controls");
    const statusField = makeElement("div", "admin-card-status");
    const statusId = `listing-status-${listing.id}`;
    const statusLabel = makeElement("label", "", "Review status");
    statusLabel.htmlFor = statusId;
    const statusSelect = document.createElement("select");
    statusSelect.id = statusId;
    [
        ["pending", "Pending"],
        ["reviewing", "In review"],
        ["listed", "Listed"],
        ["declined", "Declined"]
    ].forEach(([value, label]) => {
        const option = new Option(label, value, false, value === listing.status);
        statusSelect.add(option);
    });
    statusField.append(statusLabel, statusSelect);

    const notesField = makeElement("div", "admin-card-notes");
    const notesId = `listing-notes-${listing.id}`;
    const notesLabel = makeElement("label", "", "Admin notes");
    notesLabel.htmlFor = notesId;
    const notes = document.createElement("textarea");
    notes.id = notesId;
    notes.maxLength = 2000;
    notes.value = listing.adminNotes || "";
    notes.placeholder = "Internal follow-up notes";
    notesField.append(notesLabel, notes);

    const saveButton = makeElement("button", "admin-save-button", "Save review");
    saveButton.type = "button";
    saveButton.addEventListener("click", async () => {
        saveButton.disabled = true;
        try {
            await apiRequest(`/api/admin/listings/${listing.id}`, {
                method: "PATCH",
                body: JSON.stringify({ status: statusSelect.value, adminNotes: notes.value })
            });
            showFeedback(dashboardFeedback, `Listing #${listing.id} updated.`);
            await loadDashboard();
        } catch (error) {
            showFeedback(dashboardFeedback, error.message, true);
        } finally {
            saveButton.disabled = false;
        }
    });

    const deleteButton = makeElement("button", "admin-delete-button", "Delete");
    deleteButton.type = "button";
    deleteButton.addEventListener("click", async () => {
        if (!window.confirm(`Permanently delete listing #${listing.id}?`)) return;
        deleteButton.disabled = true;
        try {
            await apiRequest(`/api/admin/listings/${listing.id}`, { method: "DELETE" });
            showFeedback(dashboardFeedback, `Listing #${listing.id} deleted.`);
            await loadDashboard();
        } catch (error) {
            showFeedback(dashboardFeedback, error.message, true);
        } finally {
            deleteButton.disabled = false;
        }
    });

    controls.append(statusField, notesField, saveButton, deleteButton);
    card.append(controls);
    return card;
}

// Fetch counts and filtered records together, then redraw the current dashboard.
async function loadDashboard() {
    const formData = new FormData(filtersForm);
    const query = new URLSearchParams();
    for (const [key, value] of formData.entries()) {
        if (value) query.set(key, value);
    }

    const [stats, result] = await Promise.all([
        apiRequest("/api/admin/stats"),
        apiRequest(`/api/admin/listings${query.size ? `?${query}` : ""}`)
    ]);

    for (const key of ["total", "pending", "reviewing", "listed", "declined"]) {
        document.getElementById(`stat-${key}`).textContent = stats[key];
    }

    listingsContainer.replaceChildren();
    if (!result.listings.length) {
        listingsContainer.append(makeElement("p", "admin-empty-state", "No property submissions match these filters."));
        return;
    }
    result.listings.forEach((listing) => listingsContainer.append(renderListing(listing)));
}

// Login, filters, refresh, and logout are progressively enhanced with API requests.
loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submitButton = loginForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    showFeedback(loginFeedback, "");

    try {
        const formData = new FormData(loginForm);
        await apiRequest("/api/admin/login", {
            method: "POST",
            body: JSON.stringify({
                username: formData.get("username"),
                password: formData.get("password")
            })
        });
        loginForm.reset();
        setAuthenticated(true);
        await loadDashboard();
    } catch (error) {
        setAuthenticated(false);
        showFeedback(loginFeedback, error.message, true);
    } finally {
        submitButton.disabled = false;
    }
});

filtersForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    showFeedback(dashboardFeedback, "");
    try {
        await loadDashboard();
    } catch (error) {
        showFeedback(dashboardFeedback, error.message, true);
    }
});

document.getElementById("refresh-button").addEventListener("click", async () => {
    try {
        await loadDashboard();
        showFeedback(dashboardFeedback, "Listings refreshed.");
    } catch (error) {
        showFeedback(dashboardFeedback, error.message, true);
    }
});

logoutButton.addEventListener("click", async () => {
    try {
        await apiRequest("/api/admin/logout", { method: "POST" });
        setAuthenticated(false);
        showFeedback(loginFeedback, "You have signed out.");
    } catch (error) {
        showFeedback(dashboardFeedback, error.message, true);
    }
});

// Reuse a still-valid cookie after reload; otherwise leave the sign-in form visible.
async function restoreSession() {
    try {
        const session = await apiRequest("/api/admin/session");
        setAuthenticated(session.authenticated);
        if (session.authenticated) await loadDashboard();
    } catch (error) {
        setAuthenticated(false);
        showFeedback(loginFeedback, `Could not connect to the admin service: ${error.message}`, true);
    }
}

restoreSession();
