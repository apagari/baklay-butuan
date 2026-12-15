import assert from "node:assert/strict";
import { test } from "node:test";
import {
  RATING_LABELS,
  toReview,
  toReviewViewModel,
} from "../app/utils/review-adapter.ts";

const apiReview = {
  review_id: 31,
  user_id: 7,
  establishment_id: 12,
  rating: 2,
  rating_label: "Poor",
  rating_group: "bad" as const,
  review_title: "Slow service",
  review_text: "We waited forty minutes for two cups of coffee on a quiet morning.",
  created_at: "2026-12-14T20:30:00.000Z",
  is_verified_visit: true,
  author: { user_id: 7, full_name: "Maria Santos", profile_photo: null },
  photos: [{ photo_id: 4, review_id: 31, photo_url: "https://example.com/p.webp", uploaded_at: "2026-12-15T00:00:00.000Z" }],
};

test("a review keeps the API's label, group, title and verified visit", () => {
  const review = toReview(apiReview);
  assert.equal(review.id, "31");
  assert.equal(review.destinationId, "12");
  assert.equal(review.authorId, "7");
  assert.equal(review.ratingLabel, "Poor");
  assert.equal(review.ratingGroup, "bad");
  assert.equal(review.title, "Slow service");
  assert.equal(review.verifiedVisit, true);
  assert.deepEqual(review.photos, [{ id: "4", url: "https://example.com/p.webp" }]);
});

test("the view model names the place and dates in Philippine time", () => {
  const model = toReviewViewModel(toReview(apiReview), { name: "Sample Cafe", category: "Cafes" });
  assert.equal(model.establishment, "Sample Cafe");
  assert.equal(model.category, "Cafes");
  assert.equal(model.initials, "MS");
  assert.match(model.date, /Dec 15, 2026/);
  assert.deepEqual(model.photoUrls, ["https://example.com/p.webp"]);
});

test("without a known place the name stays empty instead of a placeholder", () => {
  assert.equal(toReviewViewModel(toReview(apiReview)).establishment, "");
});

test("form hints match the API's labels: 1-2 bad, 3-5 good", () => {
  assert.deepEqual(
    [1, 2, 3, 4, 5].map((stars) => `${RATING_LABELS[stars]?.label}/${RATING_LABELS[stars]?.group}`),
    ["Very poor/bad", "Poor/bad", "Good/good", "Very good/good", "Excellent/good"],
  );
});
