export default defineNuxtPlugin(() => {
  const authStore = useAuthStore();
  const savedPlaceStore = useSavedPlaceStore();
  const favoritePrompt = useFavoritePromptState();

  // Earlier versions kept a copy of the profile and photo in this browser.
  // The API holds them now, so old copies are cleared.
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith("baklay-profile")) localStorage.removeItem(key);
    }
  } catch {
    // Browser storage may be unavailable.
  }

  // The saved account is only a copy. Ask the API once per visit: a deleted
  // account or an expired token gets a 401, and the API client signs out.
  if (authStore.isAuthenticated) void authStore.fetchProfile();

  watch(
    () => (authStore.isAuthenticated ? authStore.currentUser?.id ?? null : null),
    () => {
      removeItem(storageKeys.user);
      favoritePrompt.value = null;
    },
    { immediate: true, flush: "sync" },
  );

  watch(
    [
      () => authStore.isAuthenticated,
      () => authStore.currentUser?.id,
      () => authStore.currentUser?.role,
    ],
    async () => {
      favoritePrompt.value = null;

      if (authStore.isClient) {
        await savedPlaceStore.fetchCurrentUserSavedPlaces();
      }
    },
    { immediate: true, flush: "post" },
  );
});
