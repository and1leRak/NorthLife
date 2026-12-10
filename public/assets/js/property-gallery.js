
// =========================================================
// NORTHLIFE PROPERTY GALLERY
// Image switching, mobile swipe and full-screen viewer
// =========================================================

document.addEventListener("DOMContentLoaded", function () {

    const mainImage = document.getElementById("mainPropertyImage");
    const imageCount = document.getElementById("galleryImageCount");
    const thumbnails = document.getElementById("galleryThumbnails");
    const sideGallery = document.querySelector(".gallery-side");

    const previousButton = document.getElementById("galleryPrev");
    const nextButton = document.getElementById("galleryNext");

    const openButton = document.getElementById("openGallery");
    const lightbox = document.getElementById("galleryLightbox");
    const lightboxImage = document.getElementById("lightboxImage");
    const lightboxCounter = document.getElementById("lightboxCounter");

    const closeButton = document.getElementById("closeGallery");
    const lightboxPrevious = document.getElementById("lightboxPrev");
    const lightboxNext = document.getElementById("lightboxNext");

    if (
        !mainImage ||
        !thumbnails ||
        !previousButton ||
        !nextButton ||
        !lightbox
    ) {
        return;
    }

    const thumbnailButtons = Array.from(
        thumbnails.querySelectorAll(".gallery-thumbnail")
    );

    const images = thumbnailButtons.map(function (button) {
        const image = button.querySelector("img");

        return {
            src: image.src,
            alt: image.alt
        };
    });

    if (!images.length) return;

    let currentIndex = 0;
    let touchStartX = 0;
    let touchEndX = 0;

    function renderGallery() {

        const currentImage = images[currentIndex];

        mainImage.src = currentImage.src;
        mainImage.alt = currentImage.alt;

        if (imageCount) {
            imageCount.querySelector("span").textContent =
                `${currentIndex + 1} / ${images.length}`;
        }

        // Update thumbnail selection
        thumbnailButtons.forEach(function (button, index) {
            button.classList.toggle("active", index === currentIndex);
        });

        // Update desktop side images with the next three photos
        if (sideGallery) {
            const sideButtons = sideGallery.querySelectorAll(
                ".gallery-side-image"
            );

            sideButtons.forEach(function (button, position) {

                const imageIndex =
                    (currentIndex + position + 1) % images.length;

                const image = button.querySelector("img");

                image.src = images[imageIndex].src;
                image.alt = images[imageIndex].alt;

                button.dataset.index = imageIndex;
                button.classList.remove("active");
            });
        }

        // Update full-screen viewer
        lightboxImage.src = currentImage.src;
        lightboxImage.alt = currentImage.alt;

        lightboxCounter.textContent =
            `${currentIndex + 1} / ${images.length}`;
    }

    function showImage(index) {

        currentIndex =
            (index + images.length) % images.length;

        renderGallery();
    }

    function nextImage() {
        showImage(currentIndex + 1);
    }

    function previousImage() {
        showImage(currentIndex - 1);
    }

    // Thumbnail clicks
    thumbnails.addEventListener("click", function (event) {

        const button = event.target.closest(".gallery-thumbnail");

        if (!button) return;

        showImage(Number(button.dataset.index));
    });

    // Desktop side image clicks
    if (sideGallery) {
        sideGallery.addEventListener("click", function (event) {

            const button = event.target.closest(".gallery-side-image");

            if (!button) return;

            showImage(Number(button.dataset.index));
        });
    }

    // Main image arrows
    nextButton.addEventListener("click", nextImage);
    previousButton.addEventListener("click", previousImage);

    // Mobile swipe
    const galleryMain = document.querySelector(".gallery-main");

    if (galleryMain) {

        galleryMain.addEventListener("touchstart", function (event) {
            touchStartX = event.changedTouches[0].screenX;
        }, { passive: true });

        galleryMain.addEventListener("touchend", function (event) {

            touchEndX = event.changedTouches[0].screenX;

            const difference = touchStartX - touchEndX;

            if (Math.abs(difference) < 45) return;

            if (difference > 0) {
                nextImage();
            } else {
                previousImage();
            }

        }, { passive: true });

        galleryMain.addEventListener("click", function (event) {
            if (!event.target.closest(".gallery-arrow")) {
                openGallery();
            }
        });
    }

    // Open full-screen gallery
    function openGallery() {

        lightbox.classList.add("open");
        lightbox.setAttribute("aria-hidden", "false");

        document.body.style.overflow = "hidden";

        renderGallery();

        closeButton.focus();
    }

    // Close full-screen gallery
    function closeGallery() {

        lightbox.classList.remove("open");
        lightbox.setAttribute("aria-hidden", "true");

        document.body.style.overflow = "";
    }

    if (openButton) {
        openButton.addEventListener("click", openGallery);
    }

    if (closeButton) {
        closeButton.addEventListener("click", closeGallery);
    }

    // Full-screen navigation
    if (lightboxNext) {
        lightboxNext.addEventListener("click", nextImage);
    }

    if (lightboxPrevious) {
        lightboxPrevious.addEventListener("click", previousImage);
    }

    // Keyboard controls
    document.addEventListener("keydown", function (event) {

        if (!lightbox.classList.contains("open")) return;

        if (event.key === "Escape") {
            closeGallery();
        }

        if (event.key === "ArrowRight") {
            nextImage();
        }

        if (event.key === "ArrowLeft") {
            previousImage();
        }
    });

    // Swipe inside full-screen viewer
    lightbox.addEventListener("touchstart", function (event) {
        touchStartX = event.changedTouches[0].screenX;
    }, { passive: true });

    lightbox.addEventListener("touchend", function (event) {

        touchEndX = event.changedTouches[0].screenX;

        const difference = touchStartX - touchEndX;

        if (Math.abs(difference) < 45) return;

        if (difference > 0) {
            nextImage();
        } else {
            previousImage();
        }

    }, { passive: true });

    // Initial gallery setup
    renderGallery();

});
