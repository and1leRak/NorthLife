
// Scroll the review cards one card at a time and disable arrows at either end of the track.
document.addEventListener("DOMContentLoaded", function () {

    const track = document.getElementById("reviewsTrack");
    const previousButton = document.getElementById("prevReview");
    const nextButton = document.getElementById("nextReview");

    if (!track || !previousButton || !nextButton) {
        return;
    }

    function getScrollAmount() {
        const card = track.querySelector(".review-card");

        if (!card) return 0;

        const trackStyles = window.getComputedStyle(track);
        const gap = parseFloat(trackStyles.columnGap) || 0;

        return card.getBoundingClientRect().width + gap;
    }

    function updateButtons() {
        const maxScroll = track.scrollWidth - track.clientWidth;

        previousButton.disabled = track.scrollLeft <= 2;
        nextButton.disabled = track.scrollLeft >= maxScroll - 2;
    }

    nextButton.addEventListener("click", function () {
        track.scrollBy({
            left: getScrollAmount(),
            behavior: "smooth"
        });
    });

    previousButton.addEventListener("click", function () {
        track.scrollBy({
            left: -getScrollAmount(),
            behavior: "smooth"
        });
    });

    track.addEventListener("scroll", updateButtons);

    window.addEventListener("resize", updateButtons);

    updateButtons();

});
