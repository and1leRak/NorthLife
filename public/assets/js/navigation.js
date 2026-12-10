// Add the mobile navigation fragment, reveal it after scrolling, and highlight the current section.
document.addEventListener("DOMContentLoaded", async () => {
    try {
        const response = await fetch("./navigation.html");
        if (!response.ok) {
            throw new Error(`Could not load navigation.html (${response.status})`);
        }

        document.body.insertAdjacentHTML("beforeend", await response.text());

        const nav = document.querySelector(".mobile-bottom-nav");
        if (!nav) return;

        const sections = ["home", "services", "contact"]
            .map((id) => document.getElementById(id))
            .filter(Boolean);

        function updateNavigation() {
            nav.classList.toggle("is-visible", window.scrollY > 150);

            const visibleSections = sections
                .filter((section) => section.getBoundingClientRect().top <= window.innerHeight * 0.4);
            const currentSection = visibleSections[visibleSections.length - 1];

            nav.querySelectorAll(".mobile-nav-item").forEach((item) => {
                const isCurrent = currentSection && item.hash === `#${currentSection.id}`;
                item.classList.toggle("active", Boolean(isCurrent));
                if (isCurrent) {
                    item.setAttribute("aria-current", "location");
                } else {
                    item.removeAttribute("aria-current");
                }
            });
        }

        window.addEventListener("scroll", updateNavigation, { passive: true });
        updateNavigation();
    } catch (error) {
        console.error("NorthLife mobile navigation could not be loaded:", error);
    }
});
