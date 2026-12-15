<script setup lang="ts">
import { storeToRefs } from "pinia";
import { useBookingStore } from "~/stores/booking";
import { useInquiryStore } from "~/stores/inquiry";
const { user, profileImage, displayName, logout, role, isAuthenticated, isEstablishment } = useSession();
const { theme } = useTheme();
const route = useRoute();
const bookingStore = useBookingStore();
const { pendingCount } = storeToRefs(bookingStore);
const inquiryStore = useInquiryStore();
const { unreadTotal } = storeToRefs(inquiryStore);

// The badge asks only for the number of pending bookings, on sign-in and
// on each page change.
function refreshBadge() {
  if (isAuthenticated.value && (role.value === "client" || role.value === "establishment")) {
    void bookingStore.refreshPendingCount();
    // The Messages page keeps its own list fresh while it is open.
    if (route.path !== "/messages") void inquiryStore.fetchThreads(true);
  }
}
watch([user, role, () => route.path], refreshBadge);
onMounted(refreshBadge);
const showBookingBadge = computed(() => route.path !== "/bookings" && isAuthenticated.value && pendingCount.value > 0);
const showMessageBadge = computed(() => route.path !== "/messages" && isAuthenticated.value && unreadTotal.value > 0);


const accountOpen = ref(false);
const mobileOpen = ref(false);
const navbar = ref<HTMLElement | null>(null);

const logoSrc = computed(() =>
  theme.value === "dark"
    ? "/images/branding/baklay-butuan-logo-dark.webp"
    : "/images/branding/baklay-butuan-logo.webp",
);

const mobileLinks = [
  { to: "/", label: "Home", icon: "home" },
  { to: "/explore", label: "Directory", icon: "pin" },
  { to: "/community", label: "Community", icon: "users" },
  { to: "/bookings", label: "Bookings", icon: "calendar" },
  { to: "/messages", label: "Messages", icon: "review" },
] as const;

const accountLinks = computed(() =>
  isEstablishment.value
    ? ([
        { to: "/profile", label: "My Profile", icon: "user" },
        { to: "/profile/listings", label: "My Listings", icon: "pin" },
      ] as const)
    : ([
        { to: "/profile", label: "My Profile", icon: "user" },
        { to: "/profile/reviews", label: "My Reviews", icon: "review" },
        { to: "/profile/saved", label: "Saved Places", icon: "bookmark" },
      ] as const),
);

function closeMenus() {
  accountOpen.value = false;
  mobileOpen.value = false;
}

function signOut() {
  logout();
  closeMenus();
  navigateTo("/login");
}

// Close open menus on outside press or Escape.
const accountControl = ref<HTMLElement | null>(null);

function onPointerDown(event: PointerEvent) {
  const target = event.target as Node;
  if (!navbar.value?.contains(target)) mobileOpen.value = false;
  if (!accountControl.value?.contains(target)) accountOpen.value = false;
}

function onKeyDown(event: KeyboardEvent) {
  if (event.key === "Escape") closeMenus();
}

watch([mobileOpen, accountOpen], ([mobile, account]) => {
  if (mobile || account) {
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
  } else {
    document.removeEventListener("pointerdown", onPointerDown);
    document.removeEventListener("keydown", onKeyDown);
  }
});

watch(() => route.fullPath, closeMenus);

onBeforeUnmount(() => {
  document.removeEventListener("pointerdown", onPointerDown);
  document.removeEventListener("keydown", onKeyDown);
});
</script>

<template>
  <header ref="navbar" class="navbar">
    <NuxtLink class="brand" to="/" aria-label="Baklay Butuan home">
      <img alt="Baklay Butuan — Wander, Discover, Connect" class="brand-logo" :src="logoSrc" />
    </NuxtLink>
    <nav class="nav-links" aria-label="Main navigation">
      <NuxtLink to="/" exact-active-class="active">Home</NuxtLink>
      <NuxtLink to="/explore" active-class="active">Directory</NuxtLink>
      <NuxtLink to="/community" active-class="active">Community</NuxtLink>
      <NuxtLink to="/bookings" active-class="active">
        Bookings
        <span v-if="showBookingBadge" class="count-badge">{{ pendingCount }}<span class="sr-only"> pending bookings</span></span>
      </NuxtLink>
      <NuxtLink to="/messages" active-class="active">
        Messages
        <span v-if="showMessageBadge" class="count-badge">{{ unreadTotal }}<span class="sr-only"> unread messages</span></span>
      </NuxtLink>
    </nav>
    <div class="nav-actions">
      <div v-if="user" ref="accountControl" class="account-control">
        <NuxtLink class="profile-avatar-link" to="/profile" @click="closeMenus">
          <span class="sr-only">Open My Profile</span>
          <UserAvatar decorative :image="profileImage" :name="displayName" size="small" />
        </NuxtLink>
        <button
          aria-controls="account-menu"
          :aria-expanded="accountOpen"
          class="account-button"
          type="button"
          @click="accountOpen = !accountOpen"
        >
          {{ displayName }}
        </button>
        <div v-if="accountOpen" id="account-menu" class="account-menu">
          <NuxtLink to="/profile" @click="closeMenus">Profile</NuxtLink>
          <NuxtLink v-if="isEstablishment" to="/profile/listings" @click="closeMenus">My Listings</NuxtLink>
          <template v-else>
            <NuxtLink to="/profile/saved" @click="closeMenus">Saved Places</NuxtLink>
            <NuxtLink to="/profile/reviews" @click="closeMenus">My Reviews</NuxtLink>
          </template>
          <ThemeToggle variant="menu" />
          <button type="button" @click="signOut">Log out</button>
        </div>
      </div>
      <template v-else>
        <NuxtLink class="nav-text-button" to="/login">Log in</NuxtLink>
        <NuxtLink class="signup-button" to="/register">Sign up</NuxtLink>
      </template>
    </div>
    <button
      aria-controls="mobile-navigation"
      :aria-expanded="mobileOpen"
      :aria-label="mobileOpen ? 'Close navigation menu' : 'Open navigation menu'"
      class="menu-button"
      type="button"
      @click="mobileOpen = !mobileOpen"
    >
      <AppIcon name="menu" :size="23" />
    </button>
    <nav v-if="mobileOpen" id="mobile-navigation" class="mobile-nav" aria-label="Mobile navigation">
      <NuxtLink
        v-for="link in mobileLinks"
        :key="link.to"
        :class="{ 'is-active': route.path === link.to }"
        :to="link.to"
        @click="closeMenus"
      >
        <AppIcon :name="link.icon" :size="18" />
        <span>{{ link.label }}</span>
        <span v-if="link.to === '/bookings' && showBookingBadge" class="count-badge">{{ pendingCount }}<span class="sr-only"> pending bookings</span></span>
        <span v-if="link.to === '/messages' && showMessageBadge" class="count-badge">{{ unreadTotal }}<span class="sr-only"> unread messages</span></span>
      </NuxtLink>
      <div class="mobile-nav-divider" role="separator" />
      <NuxtLink
        v-for="link in accountLinks"
        :key="link.to"
        :class="{ 'is-active': route.path === link.to }"
        :to="link.to"
        @click="closeMenus"
      >
        <AppIcon :name="link.icon" :size="18" />
        <span>{{ link.label }}</span>
      </NuxtLink>
      <div class="mobile-nav-divider" role="separator" />
      <ThemeToggle variant="mobile" />
      <button type="button" @click="signOut">
        <AppIcon name="logout" :size="18" />
        <span>Log out</span>
      </button>
    </nav>
  </header>
</template>
