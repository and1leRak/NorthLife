
/* =========================================
   NORTH LIFE - PROPERTY LISTING SYSTEM

   This is the interactive, sample-data listing page: filter and sort records,
   show details/enquiry dialogs, and place the same records on a Leaflet map.
   Update the objects below for sample content; do not treat demo records as live submissions.
========================================= */


/* =========================================
   1. PROPERTY DATABASE

   These are demonstration listings.
   Replace them with real North Life listings.
========================================= */

const properties = [

    {
        id: 1,
        purpose: "Buy",
        name: "Modern Luxury Residence",
        type: "House",
        location: "Sandton, Johannesburg",
        price: 4500000,
        bedrooms: 4,
        bathrooms: 3,
        garages: 2,
        size: 320,
        image: "assets/images/property-1.jpg",
        description:
            "A contemporary family residence featuring spacious interiors, modern finishes, generous entertainment areas and a landscaped outdoor space.",
        latitude: -26.1076,
        longitude: 28.0567
    },

    {
        id: 2,
        purpose: "Buy",
        name: "Contemporary City Apartment",
        type: "Apartment",
        location: "Rosebank, Johannesburg",
        price: 1850000,
        bedrooms: 2,
        bathrooms: 2,
        garages: 1,
        size: 110,
        image: "assets/images/property-2.jpg",
        description:
            "A stylish apartment with contemporary interiors, secure parking and convenient access to shopping, restaurants and transport.",
        latitude: -26.1450,
        longitude: 28.0430
    },

    {
        id: 3,
        purpose: "Rent",
        name: "Executive Urban Apartment",
        type: "Apartment",
        location: "Midrand, Johannesburg",
        price: 12500,
        bedrooms: 2,
        bathrooms: 2,
        garages: 1,
        size: 95,
        image: "assets/images/property-3.jpg",
        description:
            "An elegant apartment offering comfortable modern living, secure access and convenient connections to major business districts.",
        latitude: -25.9992,
        longitude: 28.1263
    },

    {
        id: 4,
        purpose: "Buy",
        name: "Family Estate Home",
        type: "Estate",
        location: "Centurion, Pretoria",
        price: 3200000,
        bedrooms: 4,
        bathrooms: 3,
        garages: 2,
        size: 280,
        image: "assets/images/property-4.jpg",
        description:
            "A spacious family home in a secure estate, offering comfortable living spaces and access to estate amenities.",
        latitude: -25.8603,
        longitude: 28.1894
    },

    {
        id: 5,
        purpose: "Rent",
        name: "Luxury Garden Townhouse",
        type: "Townhouse",
        location: "Fourways, Johannesburg",
        price: 18000,
        bedrooms: 3,
        bathrooms: 2,
        garages: 2,
        size: 160,
        image: "assets/images/property-5.jpg",
        description:
            "A beautiful townhouse with a private garden, modern kitchen and spacious living areas.",
        latitude: -25.9984,
        longitude: 28.0045
    },

    {
        id: 6,
        purpose: "Buy",
        name: "Architectural Family Home",
        type: "House",
        location: "Pretoria East, Pretoria",
        price: 2750000,
        bedrooms: 3,
        bathrooms: 2,
        garages: 2,
        size: 220,
        image: "assets/images/property-6.jpg",
        description:
            "A thoughtfully designed family home with open-plan living, contemporary finishes and excellent natural light.",
        latitude: -25.7840,
        longitude: 28.3070
    }

];


/* =========================================
   2. ELEMENT REFERENCES
========================================= */

const propertyGrid = document.getElementById("propertyGrid");

const resultCount = document.getElementById("resultCount");

const noResults = document.getElementById("noResults");

const locationFilter = document.getElementById("locationFilter");

const typeFilter = document.getElementById("typeFilter");

const minPrice = document.getElementById("minPrice");

const maxPrice = document.getElementById("maxPrice");

const bedFilter = document.getElementById("bedFilter");

const sortFilter = document.getElementById("sortFilter");

const searchBtn = document.getElementById("searchBtn");

const resetBtn = document.getElementById("resetBtn");

const propertyModal = document.getElementById("propertyModal");

const enquiryModal = document.getElementById("enquiryModal");

let selectedPurpose = "Buy";

let filteredProperties = [...properties];


/* =========================================
   3. PRICE FORMATTING
========================================= */

function formatPrice(property) {

    const price = new Intl.NumberFormat("en-ZA", {
        style: "currency",
        currency: "ZAR",
        maximumFractionDigits: 0
    }).format(property.price);

    return property.purpose === "Rent"
        ? price + " / month"
        : price;

}


/* =========================================
   4. DISPLAY PROPERTY CARDS
========================================= */

function displayProperties(list) {

    propertyGrid.innerHTML = "";

    resultCount.textContent =
        list.length + (list.length === 1
            ? " property found"
            : " properties found");


    noResults.hidden = list.length !== 0;


    list.forEach(property => {

        const card = document.createElement("article");

        card.className = "property-card";


        card.innerHTML = `

            <div class="property-image">

                <img
                    src="${property.image}"
                    alt="${property.name}"
                    loading="lazy"
                    onerror="this.onerror=null;this.src='https://placehold.co/800x500/24292d/c6a66b?text=North+Life+Property';"
                >

                <span class="property-tag">
                    ${property.purpose.toUpperCase()}
                </span>

            </div>


            <div class="property-body">

                <span class="property-type">
                    ${property.type}
                </span>

                <h3 class="property-price">
                    ${formatPrice(property)}
                </h3>

                <p class="property-location">
                    ${property.location}
                </p>


                <div class="property-features">

                    <span>🛏 ${property.bedrooms} Beds</span>

                    <span>🚿 ${property.bathrooms} Baths</span>

                    <span>🚗 ${property.garages} Garages</span>

                    <span>${property.size} m²</span>

                </div>


                <div class="property-actions">

                    <button
                        class="details-btn"
                        data-id="${property.id}"
                    >
                        VIEW DETAILS
                    </button>

                    <button
                        class="enquiry-btn"
                        data-enquiry="${property.id}"
                    >
                        ENQUIRE
                    </button>

                </div>

            </div>

        `;


        propertyGrid.appendChild(card);

    });


    updateMap(list);

}


/* =========================================
   5. FILTER PROPERTIES
========================================= */

function filterProperties() {

    const location =
        locationFilter.value.toLowerCase().trim();

    const type = typeFilter.value;

    const minimum =
        Number(minPrice.value) || 0;

    const maximum =
        Number(maxPrice.value) || Infinity;

    const bedrooms =
        Number(bedFilter.value) || 0;


    filteredProperties = properties.filter(property => {

        const matchesPurpose =
            property.purpose === selectedPurpose;

        const matchesLocation =
            property.location.toLowerCase().includes(location);

        const matchesType =
            !type || property.type === type;

        const matchesMin =
            property.price >= minimum;

        const matchesMax =
            property.price <= maximum;

        const matchesBedrooms =
            property.bedrooms >= bedrooms;


        return (
            matchesPurpose &&
            matchesLocation &&
            matchesType &&
            matchesMin &&
            matchesMax &&
            matchesBedrooms
        );

    });


    sortProperties();

}


/* =========================================
   6. SORT PROPERTY PRICES
========================================= */

function sortProperties() {

    const sortValue = sortFilter.value;

    if (sortValue === "low") {

        filteredProperties.sort(
            (a, b) => a.price - b.price
        );

    }

    else if (sortValue === "high") {

        filteredProperties.sort(
            (a, b) => b.price - a.price
        );

    }

    else {

        filteredProperties.sort(
            (a, b) => a.id - b.id
        );

    }


    displayProperties(filteredProperties);

}


/* =========================================
   7. BUY / RENT SWITCHING
========================================= */

document.querySelectorAll(".transaction-btn")
    .forEach(button => {

        button.addEventListener("click", () => {

            document.querySelectorAll(".transaction-btn")
                .forEach(btn =>
                    btn.classList.remove("active")
                );


            button.classList.add("active");

            selectedPurpose =
                button.dataset.purpose;


            filterProperties();

        });

    });


/* =========================================
   8. SEARCH BUTTON
========================================= */

searchBtn.addEventListener("click", () => {

    filterProperties();

});


/* =========================================
   9. SORT BUTTON
========================================= */

sortFilter.addEventListener("change", () => {

    sortProperties();

});


/* =========================================
   10. RESET FILTERS
========================================= */

resetBtn.addEventListener("click", () => {

    locationFilter.value = "";

    typeFilter.value = "";

    minPrice.value = "";

    maxPrice.value = "";

    bedFilter.value = "";

    sortFilter.value = "default";


    selectedPurpose = "Buy";


    document.querySelectorAll(".transaction-btn")
        .forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.purpose === "Buy"
            );

        });


    filterProperties();

});


/* =========================================
   11. PROPERTY DETAILS
========================================= */

function openPropertyDetails(id) {

    const property = properties.find(
        item => item.id === Number(id)
    );

    if (!property) return;


    const details = document.getElementById(
        "propertyDetails"
    );


    details.innerHTML = `

        <img
            class="modal-property-image"
            src="${property.image}"
            alt="${property.name}"
        >

        <span class="eyebrow">
            ${property.purpose.toUpperCase()} · ${property.type.toUpperCase()}
        </span>

        <h2>${property.name}</h2>

        <h3 class="property-price">
            ${formatPrice(property)}
        </h3>

        <p>${property.location}</p>


        <div class="modal-detail-features">

            <span>🛏 ${property.bedrooms} Bedrooms</span>

            <span>🚿 ${property.bathrooms} Bathrooms</span>

            <span>🚗 ${property.garages} Garages</span>

            <span>${property.size} m²</span>

        </div>


        <div class="modal-description">

            <h3>Property overview</h3>

            <p>${property.description}</p>

        </div>


        <div class="modal-actions">

            <button
                class="enquiry-btn"
                onclick="openEnquiry(${property.id})"
            >
                REQUEST A VIEWING
            </button>

            <button
                class="details-btn"
                onclick="showPropertyOnMap(${property.id})"
            >
                VIEW LOCATION
            </button>

        </div>

    `;


    propertyModal.classList.add("show");

    document.body.style.overflow = "hidden";

}


/* =========================================
   12. ENQUIRY MODAL
========================================= */

function openEnquiry(id) {

    const property = properties.find(
        item => item.id === Number(id)
    );

    if (!property) return;


    propertyModal.classList.remove("show");

    document.getElementById("enquiryProperty").textContent =
        property.name + " · " + property.location;

    document.getElementById("enquiryPropertyName").value =
        property.name;


    enquiryModal.classList.add("show");

    document.body.style.overflow = "hidden";

}


/* =========================================
   13. CLOSE MODALS
========================================= */

function closeAllModals() {

    propertyModal.classList.remove("show");

    enquiryModal.classList.remove("show");

    document.body.style.overflow = "";

}


document.getElementById("closeModal")
    .addEventListener("click", closeAllModals);

document.getElementById("closeEnquiry")
    .addEventListener("click", closeAllModals);


window.addEventListener("click", event => {

    if (
        event.target === propertyModal ||
        event.target === enquiryModal
    ) {

        closeAllModals();

    }

});


document.addEventListener("keydown", event => {

    if (event.key === "Escape") {
        closeAllModals();
    }

});


/* =========================================
   14. PROPERTY ENQUIRY SUBMISSION

   Replace the email address below with
   North Life's actual enquiries address.
========================================= */

document.getElementById("enquiryForm")
    .addEventListener("submit", event => {

        event.preventDefault();


        const propertyName =
            document.getElementById(
                "enquiryPropertyName"
            ).value;

        const name =
            document.getElementById("clientName").value;

        const email =
            document.getElementById("clientEmail").value;

        const phone =
            document.getElementById("clientPhone").value;

        const type =
            document.getElementById("enquiryType").value;

        const message =
            document.getElementById("clientMessage").value;


        const recipient = "enquiries@northlife.co.za";

        const subject = encodeURIComponent(
            "Property enquiry: " + propertyName
        );

        const body = encodeURIComponent(

            "PROPERTY ENQUIRY\n\n" +

            "Property: " + propertyName + "\n" +

            "Name: " + name + "\n" +

            "Email: " + email + "\n" +

            "Phone: " + phone + "\n" +

            "Enquiry type: " + type + "\n\n" +

            "Message:\n" + message

        );


        window.location.href =
            `mailto:${recipient}?subject=${subject}&body=${body}`;

    });


/* =========================================
   15. INTERACTIVE MAP
========================================= */

const map = L.map("propertyMap").setView(
    [-26.08, 28.10],
    10
);


L.tileLayer(
    "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    {
        maxZoom: 19,

        attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }
).addTo(map);


const markerLayer = L.layerGroup().addTo(map);


/* Update map when filters change */

function updateMap(list) {

    markerLayer.clearLayers();


    list.forEach(property => {

        const marker = L.marker([
            property.latitude,
            property.longitude
        ]).addTo(markerLayer);


        marker.bindPopup(`

            <strong>${property.name}</strong>

            <p>${property.location}</p>

            <div class="map-price">
                ${formatPrice(property)}
            </div>

        `);


        marker.on("click", () => {

            // Map markers can open the full property profile.
            // The popup remains available for location and price.

        });

    });


}


/* =========================================
   16. SHOW PROPERTY LOCATION
========================================= */

function showPropertyOnMap(id) {

    const property = properties.find(
        item => item.id === Number(id)
    );

    if (!property) return;


    closeAllModals();


    document.getElementById("propertyMap")
        .scrollIntoView({
            behavior: "smooth",
            block: "center"
        });


    map.setView(
        [property.latitude, property.longitude],
        15
    );


    markerLayer.eachLayer(marker => {

        const position = marker.getLatLng();

        if (
            position.lat === property.latitude &&
            position.lng === property.longitude
        ) {

            marker.openPopup();

        }

    });

}


/* =========================================
   17. PROPERTY BUTTON EVENTS
========================================= */

propertyGrid.addEventListener("click", event => {

    const detailsButton =
        event.target.closest("[data-id]");

    const enquiryButton =
        event.target.closest("[data-enquiry]");


    if (detailsButton) {

        openPropertyDetails(
            detailsButton.dataset.id
        );

    }


    if (enquiryButton) {

        openEnquiry(
            enquiryButton.dataset.enquiry
        );

    }

});


/* =========================================
   18. INITIAL PAGE LOAD
========================================= */

filterProperties();
