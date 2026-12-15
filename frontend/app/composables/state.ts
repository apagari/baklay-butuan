import type { Theme } from "~/types";

// Shared application state. Each piece is created once with useState and
// starts from what this browser saved last time.

export const useUserState = () => {
  const authStore = useAuthStore();

  return computed<string | null>(() =>
    authStore.isAuthenticated
      ? authStore.currentUser?.id ?? null
      : null
  );
};

/** Place name shown in the "sign in to save" dialog, or null when closed. */
export const useFavoritePromptState = () =>
  useState<string | null>("favorite-prompt", () => null);

export const useThemeState = () =>
  useState<Theme>("theme", () => (readItem(storageKeys.theme) === "dark" ? "dark" : "light"));
