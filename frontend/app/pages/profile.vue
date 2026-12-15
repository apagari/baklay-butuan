<script setup lang="ts">
useHead({ title: "My Profile · Baklay Butuan" });

const route = useRoute();
const authStore = useAuthStore();
const profileLoading = ref(false);
const profileError = ref("");
let profileRequestId = 0;

async function refreshProfile() {
  if (authStore.loading || !authStore.isAuthenticated) return;
  const accountId = authStore.currentUser?.id;
  const requestId = ++profileRequestId;
  profileLoading.value = true;
  profileError.value = "";
  try {
    const result = await authStore.fetchProfile();
    if (requestId !== profileRequestId || authStore.currentUser?.id !== accountId) return;
    if (!result) profileError.value = authStore.error ?? "Failed to refresh profile.";
  } finally {
    if (requestId === profileRequestId) profileLoading.value = false;
  }
}
onMounted(refreshProfile);
const {
  user,
  currentUser,
  isEstablishment,
  profile,
  profileImage,
  uploadProfilePhoto,
} = useSession();
const {
  myReviews,
  reviewsLoading,
  reviewsError,
  refreshReviews,
  favorites,
  favoritesLoading,
  favoritesError,
} = useMyActivity();

onMounted(refreshReviews);

watch(user, (accountId) => {
  if (accountId) {
    void refreshReviews();
  }
});

const editing = ref(false);
const changingPassword = ref(false);
const deleting = ref(false);
const uploading = ref(false);
const uploadError = ref("");

// Reviews and saved places belong to clients; listings to establishments.
const tabs = computed(() =>
  isEstablishment.value
    ? [
        { to: "/profile", label: "Overview" },
        { to: "/profile/listings", label: "My Listings" },
      ]
    : [
        { to: "/profile", label: "Overview" },
        { to: "/profile/reviews", label: "My Reviews" },
        { to: "/profile/saved", label: "Saved Places" },
      ],
);

watch(user, () => {
  profileRequestId++;
  profileLoading.value = false;
  uploadError.value = "";
  profileError.value = "";
  editing.value = false;
  changingPassword.value = false;
}, { flush: "sync" });
onBeforeUnmount(() => {
  profileRequestId++;
});

// The API checks the file (JPEG, PNG or WebP, up to 5 MB) and says why if not.
async function changeProfilePhoto(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file || uploading.value) return;
  uploadError.value = "";
  uploading.value = true;
  try {
    uploadError.value = await uploadProfilePhoto(file);
  } finally {
    uploading.value = false;
  }
}
</script>

<template>
  <main class="directory-page profile-page">
    <section class="profile-hero">
      <div class="page-width profile-header">
        <div class="profile-photo-control">
            <UserAvatar
              :image="profileImage"
              :name="profile.name"
              size="large"
            />

            <label class="profile-upload">
              {{ uploading ? "Uploading..." : "Change photo" }}
              <input
                accept="image/jpeg,image/png,image/webp"
                :disabled="uploading"
                type="file"
                @change="changeProfilePhoto"
              />
            </label>

            <small>JPEG, PNG or WebP, up to 5 MB.</small>
          </div>
        <div>
          <p class="eyebrow">{{ isEstablishment ? "ESTABLISHMENT PROFILE" : "MY PROFILE" }}</p>
          <h1>{{ profile.name }}</h1>
          <p class="profile-username">{{ currentUser?.email }}</p>
          <div class="profile-stats">
            <span>
                <strong>
                  {{
                    reviewsLoading || reviewsError
                      ? "—"
                      : myReviews.length
                  }}
                </strong>
                {{ myReviews.length === 1 && !reviewsLoading && !reviewsError ? "review" : "reviews" }}
              </span>
            <span>
              <strong>
                {{
                  favoritesLoading || favoritesError
                    ? "—"
                    : favorites.length
                }}
              </strong>
              bookmarked
            </span>
          </div>
          <p v-if="profileLoading" role="status">Refreshing profile...</p>
          <div v-else-if="profileError" role="alert">
            <p class="form-error">{{ profileError }}</p>
            <AppButton variant="secondary" @click="refreshProfile">Retry Profile</AppButton>
          </div>
          <div class="profile-account-actions">
            <AppButton variant="secondary" :disabled="profileLoading || authStore.loading" @click="editing = true">Edit Profile</AppButton>
            <AppButton variant="secondary" @click="changingPassword = true">Change Password</AppButton>
          </div>
          <button class="profile-remove" type="button" @click="deleting = true">
            Delete account
          </button>
          <p v-if="uploadError" class="form-error" role="alert">{{ uploadError }}</p>
        </div>
      </div>
    </section>
    <nav class="profile-tabs page-width" aria-label="Profile sections">
      <button
        v-for="tab in tabs"
        :key="tab.to"
        :class="{ 'is-active': route.path === tab.to }"
        :aria-current="route.path === tab.to ? 'page' : undefined"
        type="button"
        @click="navigateTo(tab.to)"
      >
        {{ tab.label }}
      </button>
    </nav>
    <section class="profile-content page-width">
      <NuxtPage />
    </section>
    <ProfileEditProfileModal v-if="editing" @close="editing = false" />
    <ProfileChangePasswordModal v-if="changingPassword" @close="changingPassword = false" />
    <ProfileDeleteAccountModal v-if="deleting" @close="deleting = false" />
  </main>
</template>
