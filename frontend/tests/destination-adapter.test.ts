import assert from "node:assert/strict";
import { test } from "node:test";
import {
  categoryPlaceholder,
  toCategory,
  toDestination,
  toDestinationViewModel,
} from "../app/utils/destination-adapter.ts";

const listItem = {
  establishment_id: 12,
  establishment_name: "Sample Cafe",
  description: null,
  address: "Sample address, Butuan City",
  contact_number: null,
  opening_hours: "7 AM to 9 PM",
  cover_photo: null,
  created_at: "2026-12-11T14:36:15.601Z",
  category: { category_id: 4, category_name: "Cafes" },
  average_rating: null,
  review_count: 0,
  saved_place_id: null,
};

test("a list item becomes a Destination with string ids and safe defaults", () => {
  const destination = toDestination(listItem);
  assert.equal(destination.id, "12");
  assert.equal(destination.name, "Sample Cafe");
  assert.equal(destination.location, "Sample address, Butuan City");
  assert.equal(destination.category, "Cafes");
  assert.equal(destination.categoryId, 4);
  assert.equal(destination.description, "");
  assert.equal(destination.image, "");
  assert.equal(destination.rating, 0);
  assert.equal(destination.reviewCount, 0);
  assert.equal(destination.openingHours, "7 AM to 9 PM");
  assert.equal(destination.establishmentId, null);
  assert.equal(destination.isBookable, true);
});

test("a detail carries the owner's id and the rating", () => {
  const destination = toDestination({
    ...listItem,
    average_rating: 4.3,
    review_count: 7,
    cover_photo: "https://example.com/a.webp",
    owner_user_id: 23,
    visited_at: null,
    my_review_id: null,
  });
  assert.equal(destination.establishmentId, "23");
  assert.equal(destination.rating, 4.3);
  assert.equal(destination.image, "https://example.com/a.webp");
});

test("the view model formats the rating and keeps any category", () => {
  const model = toDestinationViewModel(
    toDestination({
      ...listItem,
      average_rating: 4.25,
      review_count: 3,
      category: { category_id: 9, category_name: "Museums" },
    }),
  );
  assert.equal(model.rating, "4.3");
  assert.equal(model.reviews, 3);
  assert.equal(model.category, "Museums");
  assert.equal(model.placeholder, "Place");
  assert.deepEqual(model.photos, []);
});

test("placeholders follow the API's category names", () => {
  assert.equal(categoryPlaceholder("Hotels"), "Hotel");
  assert.equal(categoryPlaceholder("Cafes"), "Café");
  assert.equal(categoryPlaceholder("Tourist Spots"), "Tourist spot");
});

test("a category keeps its id and listing count", () => {
  assert.deepEqual(
    toCategory({ category_id: 3, category_name: "Hotels", description: null, establishment_count: 2 }),
    { id: 3, name: "Hotels", description: "", count: 2 },
  );
});
