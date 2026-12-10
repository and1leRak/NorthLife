/*
 * Load reusable header, footer, and contact fragments into data-include placeholders.
 * After loading, initialize shared page controls and announce that components are ready.
 */
document.addEventListener("DOMContentLoaded", async () => {
    const placeholders = [...document.querySelectorAll("[data-include]")];

    await Promise.all(placeholders.map(async (placeholder) => {
        const file = placeholder.dataset.include;
        if (!file) return;

        try {
            const response = await fetch(file);
            if (!response.ok) {
                throw new Error(`${response.status} ${response.statusText} — ${file}`);
            }

            placeholder.innerHTML = await response.text();
            placeholder.dataset.loaded = "true";
        } catch (error) {
            console.error("North Life component could not load:", error);
            placeholder.dataset.loaded = "false";
        }
    }));

    const year = document.getElementById("current-year");
    if (year) year.textContent = new Date().getFullYear();

    // Initialise any budget sliders after the page markup is available.
    document.querySelectorAll(".budget-slider").forEach((slider) => {
        const display = document.getElementById(
            slider.id === "min-price" ? "min-price-display" : "max-price-display"
        );

        const update = () => {
            if (!display) return;
            display.textContent = new Intl.NumberFormat("en-ZA", {
                style: "currency",
                currency: "ZAR",
                maximumFractionDigits: 0
            }).format(Number(slider.value));
        };

        slider.addEventListener("input", update);
        update();
    });

    document.dispatchEvent(new Event("componentsLoaded"));
});
