import assert from "node:assert/strict";
import { test } from "node:test";
import {
  formatVisitDate,
  needsReview,
  savedPlaceStage,
  savedPlaceToViewModel,
  toSavedPlace,
} from "../app/utils/saved-place-adapter.ts";

const apiSaved = {
  saved_place_id: 7,
  establishment_id: 12,
  saved_at: "2026-12-15T02:00:00.000Z",
  visited_at: null,
  review_id: null,
  establishment: {
    establishment_id: 12,
    establishment_name: "Sample Cafe",
    address: "Sample address, Butuan City",
    cover_photo: null,
    category: { category_id: 4, category_name: "Cafes" },
  },
};

test("a saved place keeps string ids and the embedded listing", () => {
  const record = toSavedPlace(apiSaved);
  assert.equal(record.id, "7");
  assert.equal(record.destinationId, "12");
  assert.equal(record.visitedAt, null);
  assert.equal(record.reviewId, null);
  assert.equal(record.place.name, "Sample Cafe");
  assert.equal(record.place.category, "Cafes");
});

test("the stage follows the visit: to visit, visited, reviewed", () => {
  assert.equal(savedPlaceStage(toSavedPlace(apiSaved)), "to_visit");
  const visited = toSavedPlace({ ...apiSaved, visited_at: "2026-12-15T03:00:00.000Z" });
  assert.equal(savedPlaceStage(visited), "visited");
  assert.equal(needsReview(visited), true);
  const reviewed = toSavedPlace({ ...apiSaved, visited_at: "2026-12-15T03:00:00.000Z", review_id: 3 });
  assert.equal(savedPlaceStage(reviewed), "reviewed");
  assert.equal(needsReview(reviewed), false);
});

test("a place reviewed without a recorded visit still counts as reviewed", () => {
  assert.equal(needsReview(toSavedPlace({ ...apiSaved, review_id: 3 })), false);
});

test("the card uses the listing id, so it links to the place page", () => {
  const model = savedPlaceToViewModel(toSavedPlace(apiSaved));
  assert.equal(model.id, "12");
  assert.equal(model.placeholder, "Café");
  assert.deepEqual(model.photos, []);
});

test("visit dates are shown in Philippine time", () => {
  // 20:30 UTC on 14 Dec is already 15 Dec in Manila.
  assert.match(formatVisitDate("2026-12-14T20:30:00.000Z"), /Dec 15, 2026/);
});
