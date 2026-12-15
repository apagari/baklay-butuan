import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyListingForm, toListingBody } from "../app/utils/listings.ts";

const filled = {
  ...emptyListingForm(),
  categoryId: "3",
  name: "  Riverside Inn ",
  address: " J.C. Aquino Ave ",
};

test("a new listing leaves out blank optional fields", () => {
  assert.deepEqual(toListingBody(filled, false), {
    category_id: 3,
    establishment_name: "Riverside Inn",
    address: "J.C. Aquino Ave",
  });
});

test("an edit clears blank optional fields with null", () => {
  assert.deepEqual(toListingBody({ ...filled, openingHours: " 8 AM - 5 PM " }, true), {
    category_id: 3,
    establishment_name: "Riverside Inn",
    description: null,
    address: "J.C. Aquino Ave",
    contact_number: null,
    opening_hours: "8 AM - 5 PM",
  });
});

test("no category chosen sends no category, so the API asks for one", () => {
  assert.equal("category_id" in toListingBody(emptyListingForm(), false), false);
});
