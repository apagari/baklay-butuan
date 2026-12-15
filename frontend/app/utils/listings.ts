import type { Destination } from "../types/destination";

/** Field limits the API enforces, repeated here only for maxlength hints. */
export const LISTING_LIMITS = {
  name: 200,
  description: 2000,
  address: 255,
  contactNumber: 30,
  openingHours: 255,
} as const;

/** The listing form, as the owner fills it in. */
export interface ListingForm {
  categoryId: string;
  name: string;
  description: string;
  address: string;
  contactNumber: string;
  openingHours: string;
}

/** Body for POST /establishments and PATCH /establishments/:id. */
export interface ListingBody {
  category_id?: number;
  establishment_name?: string;
  description?: string | null;
  address?: string;
  contact_number?: string | null;
  opening_hours?: string | null;
}

export function emptyListingForm(): ListingForm {
  return { categoryId: "", name: "", description: "", address: "", contactNumber: "", openingHours: "" };
}

export function listingFormFrom(place: Destination): ListingForm {
  return {
    categoryId: String(place.categoryId),
    name: place.name,
    description: place.description,
    address: place.location,
    contactNumber: place.contactNumber ?? "",
    openingHours: place.openingHours ?? "",
  };
}

/**
 * Builds the request body. A new listing leaves out blank optional fields;
 * an edit sends null for them, which clears the stored value.
 */
export function toListingBody(form: ListingForm, editing: boolean): ListingBody {
  const optional = (value: string) => {
    const trimmed = value.trim();
    return trimmed ? trimmed : editing ? null : undefined;
  };
  const body: ListingBody = {
    category_id: form.categoryId ? Number(form.categoryId) : undefined,
    establishment_name: form.name.trim(),
    description: optional(form.description),
    address: form.address.trim(),
    contact_number: optional(form.contactNumber),
    opening_hours: optional(form.openingHours),
  };
  for (const key of Object.keys(body) as (keyof ListingBody)[]) {
    if (body[key] === undefined) delete body[key];
  }
  return body;
}
