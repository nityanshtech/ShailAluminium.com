import { readPublicReviews, submitReview } from "./api-config.js";

const $ = selector => document.querySelector(selector);
const reviewsList = $("#customerReviewsList");
const form = $("#feedbackForm");
const submitButton = form?.querySelector('[type="submit"]');
const status = $("#feedbackSubmitStatus");

function renderReviews(reviews) {
    reviewsList.replaceChildren();
    if (!reviews.length) {
        const empty = document.createElement("p");
        empty.className = "review-empty";
        empty.textContent = "Be the first to share your experience with SHAIL.";
        reviewsList.append(empty);
        return;
    }

    reviews.forEach(review => {
        const card = document.createElement("article");
        card.className = "customer-review-card";

        const stars = document.createElement("span");
        stars.className = "customer-review-stars";
        stars.setAttribute("role", "img");
        stars.setAttribute("aria-label", `${review.rating} out of 5 stars`);
        stars.textContent = `${"★".repeat(review.rating)}${"☆".repeat(5 - review.rating)}`;

        const message = document.createElement("p");
        message.className = "customer-review-message";
        message.textContent = review.message;

        const name = document.createElement("strong");
        name.className = "customer-review-name";
        name.textContent = review.name;

        const date = document.createElement("time");
        date.className = "customer-review-date";
        const createdAt = new Date(Number(review.createdAt));
        if (!Number.isNaN(createdAt.getTime())) {
            date.dateTime = createdAt.toISOString();
            date.textContent = new Intl.DateTimeFormat("en-IN", {
                day: "numeric", month: "short", year: "numeric"
            }).format(createdAt);
        }

        const footer = document.createElement("div");
        footer.className = "customer-review-footer";
        footer.append(name, date);
        card.append(stars, message, footer);
        reviewsList.append(card);
    });
}

async function loadReviews() {
    if (!reviewsList) return;
    try {
        const { reviews } = await readPublicReviews();
        if (!Array.isArray(reviews)) throw new Error("The review service returned invalid data.");
        renderReviews(reviews);
    } catch (error) {
        console.error("Unable to load public SHAIL reviews.", error);
        reviewsList.replaceChildren();
        const message = document.createElement("p");
        message.className = "review-empty";
        message.textContent = "Customer reviews are temporarily unavailable.";
        reviewsList.append(message);
    }
}

$("#writeReview")?.addEventListener("click", () => $("#feedbackOpen")?.click());

form?.addEventListener("submit", async event => {
    event.preventDefault();
    if (!form.reportValidity() || !submitButton || !status) return;

    const formData = new FormData(form);
    submitButton.disabled = true;
    status.textContent = "Submitting your feedback...";
    status.classList.remove("error");

    try {
        const result = await submitReview({
            name: String(formData.get("name") || "").trim(),
            rating: Number(formData.get("rating")),
            message: String(formData.get("message") || "").trim(),
            publishConsent: formData.get("publishConsent") === "on"
        });
        form.reset();
        status.textContent = result.message || "Thank you. Your feedback is awaiting approval.";
        await loadReviews();
    } catch (error) {
        console.error("Unable to submit SHAIL customer feedback.", error);
        status.textContent = error.message || "Feedback could not be submitted. Please try again.";
        status.classList.add("error");
    } finally {
        submitButton.disabled = false;
    }
});

loadReviews();
