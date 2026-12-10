// Keep the homepage search tabs accessible and translate each choice into search-form values.
document.addEventListener("DOMContentLoaded", () => {
    const searchForm = document.querySelector(".search-form");
    const propertyType = document.getElementById("property-type");
    const searchStatus = document.getElementById("search-status");
    const searchTabs = document.querySelectorAll(".search-tab");

    if (!searchForm || !propertyType || !searchStatus) return;

    searchTabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            searchTabs.forEach((item) => {
                item.classList.remove("active");
                item.setAttribute("aria-pressed", "false");
            });

            tab.classList.add("active");
            tab.setAttribute("aria-pressed", "true");

            if (tab.dataset.type === "rental") {
                searchStatus.value = "rent";
                propertyType.value = "";
            } else {
                searchStatus.value = "";
                propertyType.value = tab.dataset.type === "student"
                    ? "apartment"
                    : "commercial";
            }
        });
    });
});
