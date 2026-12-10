// Show the current cookie notice and an accessible summary of the site's storage choices.
const COOKIE_NOTICE_KEY = "northlife-cookie-notice-dismissed";

function initializeCookieControls() {
    const root = document.getElementById("cookie-controls-root");
    if (!root || root.dataset.initialized === "true") return;

    root.dataset.initialized = "true";
    root.innerHTML = `
        <section class="cookie-banner" id="cookie-banner" aria-labelledby="cookie-banner-title" role="region">
            <div class="cookie-banner-copy">
                <span class="section-eyebrow">Privacy choices</span>
                <h2 id="cookie-banner-title">Cookies and website storage</h2>
                <p>NorthLife currently uses only essential admin-session cookies. Analytics and advertising cookies are not enabled.</p>
            </div>
            <div class="cookie-banner-actions">
                <button type="button" class="cookie-secondary-button" data-open-cookie-settings>Cookie settings</button>
                <button type="button" class="cookie-primary-button" data-dismiss-cookie-banner>Got it</button>
            </div>
            <p class="cookie-banner-status" id="cookie-banner-status" role="status" aria-live="polite"></p>
        </section>

        <dialog class="cookie-settings-dialog" id="cookie-settings-dialog" aria-labelledby="cookie-settings-title">
            <div class="cookie-settings-content">
                <div class="cookie-settings-heading">
                    <div>
                        <span class="section-eyebrow">NorthLife privacy</span>
                        <h2 id="cookie-settings-title">Cookie settings</h2>
                    </div>
                    <button type="button" class="cookie-dialog-close" data-close-cookie-settings aria-label="Close cookie settings">×</button>
                </div>
                <p class="cookie-settings-intro">This site does not currently use analytics or advertising cookies. The only cookie is created when an administrator signs in.</p>

                <section class="cookie-category" aria-labelledby="essential-cookie-title">
                    <div class="cookie-category-heading">
                        <h3 id="essential-cookie-title">Essential admin session</h3>
                        <span class="cookie-always-on">Always active when needed</span>
                    </div>
                    <p>The <code>northlife_admin</code> cookie keeps the protected admin session signed in. It is HttpOnly, SameSite=Strict, expires after 8 hours, and is marked Secure in production. It is set only after admin login.</p>
                </section>

                <section class="cookie-category" aria-labelledby="notice-storage-title">
                    <div class="cookie-category-heading">
                        <h3 id="notice-storage-title">Remember this notice</h3>
                        <span class="cookie-always-on">Optional local storage</span>
                    </div>
                    <p>If you dismiss the notice, this browser saves a small local-storage preference so the banner stays closed on your next visit. This is not a cookie and contains no personal details.</p>
                </section>

                <p class="cookie-future-note">Optional analytics or marketing tools are not currently installed. If that changes, this settings panel and the privacy policy must be updated before those tools are enabled.</p>
                <div class="cookie-settings-actions">
                    <a href="privacy-policy.html#cookies">Read the privacy policy</a>
                    <button type="button" class="cookie-primary-button" data-close-cookie-settings>Close settings</button>
                </div>
            </div>
        </dialog>
    `;

    const banner = document.getElementById("cookie-banner");
    const dialog = document.getElementById("cookie-settings-dialog");
    const status = document.getElementById("cookie-banner-status");

    try {
        banner.hidden = window.localStorage.getItem(COOKIE_NOTICE_KEY) === "dismissed";
    } catch (error) {
        console.warn("NorthLife could not read the cookie notice preference:", error);
    }

    document.addEventListener("click", (event) => {
        if (!(event.target instanceof Element)) return;
        const settingsButton = event.target.closest("[data-open-cookie-settings]");
        const dismissButton = event.target.closest("[data-dismiss-cookie-banner]");
        const closeButton = event.target.closest("[data-close-cookie-settings]");

        if (settingsButton) {
            event.preventDefault();
            if (!dialog.open) dialog.showModal();
        } else if (dismissButton) {
            try {
                window.localStorage.setItem(COOKIE_NOTICE_KEY, "dismissed");
            } catch (error) {
                status.textContent = "Your browser could not save this preference, so the notice may appear again.";
                console.warn("NorthLife could not save the cookie notice preference:", error);
                window.setTimeout(() => {
                    banner.hidden = true;
                }, 6000);
                return;
            }
            banner.hidden = true;
        } else if (closeButton && dialog.open) {
            dialog.close();
        }
    });

    dialog.addEventListener("click", (event) => {
        if (event.target === dialog) dialog.close();
    });
}

// Shared footer markup is injected asynchronously; the admin page provides its root directly.
document.addEventListener("componentsLoaded", initializeCookieControls, { once: true });
document.addEventListener("DOMContentLoaded", initializeCookieControls, { once: true });
