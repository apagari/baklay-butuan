/** A category name as the API returns it, e.g. "Hotels". */
export type CategoryName = string;

export interface Establishment {
  name: string;
  category: CategoryName;
  location: string;
  description: string;
  rating: string;
  reviews: number;
  /** Short label used when a photo is unavailable. */
  placeholder: string;
  photos: string[];
}

export interface DestinationViewModel extends Establishment {
  id: string;
  categoryId: number;
  contactNumber: string | null;
  openingHours: string | null;
  establishmentId: string | null;
  isBookable: boolean;
}

export interface ReviewViewModel {
  id: string;
  destinationId: string;
  authorId: string;
  initials: string;
  name: string;
  avatarUrl?: string;
  date: string;
  createdAt: number;
  establishment: string;
  category: string;
  rating: number;
  ratingLabel: string;
  ratingGroup: "good" | "bad";
  title: string;
  text: string;
  photos: { id: string; url: string }[];
  photoUrls: string[];
  /** The author has a completed booking at the place. */
  verifiedVisit: boolean;
}


/** What the API stores about a person, besides email and photo. */
export interface Profile {
  name: string;
}

export type Role = "client" | "establishment";

export interface Account {
  role: Role;
  /** Name of the place an establishment account manages. */
  establishment?: string;
}

export type Theme = "light" | "dark";

export type IconName =
  | "arrow"
  | "bed"
  | "calendar"
  | "camera"
  | "coffee"
  | "compass"
  | "cutlery"
  | "home"
  | "image"
  | "bookmark"
  | "logout"
  | "menu"
  | "moon"
  | "pin"
  | "review"
  | "search"
  | "star"
  | "sun"
  | "user"
  | "users";
