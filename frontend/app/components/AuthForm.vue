
<script setup lang="ts">
import type { UserRole } from "~/types/auth";

const props = defineProps<{
  mode: "login" | "register";
}>();

const {
  signIn,
  register,
  loading,
  isAuthenticated,
  role: sessionRole,
  error: authError,
} = useSession();

const { theme } = useTheme();

const isLogin = computed(() => props.mode === "login");

const logoSrc = computed(() =>
  theme.value === "dark"
    ? "/images/branding/baklay-butuan-logo-dark.webp"
    : "/images/branding/baklay-butuan-logo.webp"
);

const roleOptions: { value: UserRole; label: string }[] = [
  { value: "client", label: "Traveler or resident: save, book and review places" },
  { value: "establishment", label: "Establishment: list and manage my business" },
];

const name = ref("");
const role = ref<UserRole>("client");
const email = ref("");
const password = ref("");
const confirmation = ref("");
const showPassword = ref(false);
const error = ref("");
const notice = ref("");

function validate() {
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailPattern.test(email.value.trim())) {
    return "Enter a valid email address.";
  }

  if (!password.value.trim()) {
    return "Enter your password.";
  }

  if (!isLogin.value) {
    if (!name.value.trim()) {
      return "Enter your name.";
    }

    if (password.value.length < 8 || password.value.length > 72) {
      return "Password must be 8 to 72 characters long.";
    }

    if (password.value !== confirmation.value) {
      return "Passwords do not match.";
    }
  }

  return "";
}

async function submit() {
  if (loading.value) return;

  notice.value = "";
  error.value = validate();

  if (error.value) return;

  const payload = {
    email: email.value.trim().toLowerCase(),
    password: password.value,
  };

  const account = isLogin.value
    ? await signIn(payload)
    : await register({
        ...payload,
        name: name.value.trim(),
        role: role.value,
      });

  if (!account || !isAuthenticated.value) {
    error.value =
      authError.value ??
      "Authentication failed. Please try again.";
    return;
  }

  password.value = "";
  confirmation.value = "";

  // Establishment accounts start on their booking requests.
  await navigateTo(
    sessionRole.value === "establishment" ? "/bookings" : "/",
    { replace: true },
  );
}

function forgotPassword() {
  notice.value =
    "Password recovery isn't available yet. Ask an administrator for help.";
}
</script>

<template>
  <main class="auth-page">
    <div class="auth-decoration auth-decoration-one" />
    <div class="auth-decoration auth-decoration-two" />

    <ThemeToggle variant="auth" />

    <section class="auth-container" aria-labelledby="auth-title">
      <NuxtLink class="auth-brand" to="/login">
        <img
          alt="Baklay Butuan — Wander, Discover, Connect"
          :src="logoSrc"
        />
      </NuxtLink>

      <p class="eyebrow">BAKLAY BUTUAN ACCOUNT</p>

      <h1 id="auth-title">
        {{ isLogin ? "Welcome back" : "Join Baklay Butuan" }}
      </h1>

      <p class="auth-intro">
        {{
          isLogin
            ? "Sign in to continue sharing your Butuan discoveries."
            : "Create an account to save, book and review places, or to list your establishment."
        }}
      </p>

      <form class="auth-form" novalidate @submit.prevent="submit">
        <FormField v-if="!isLogin" label="NAME">
          <input
            v-model="name"
            name="name"
            placeholder="Your display name"
            type="text"
            autocomplete="name"
          />
        </FormField>

        <SelectField
          v-if="!isLogin"
          v-model="role"
          label="ACCOUNT TYPE"
          name="role"
          :options="roleOptions"
        />

        <FormField label="EMAIL">
          <input
            v-model="email"
            name="email"
            placeholder="you@example.com"
            type="email"
            autocomplete="email"
          />
        </FormField>

        <FormField label="PASSWORD">
          <span class="password-field">
            <input
              v-model="password"
              name="password"
              placeholder="Enter your password"
              :type="showPassword ? 'text' : 'password'"
              :autocomplete="isLogin ? 'current-password' : 'new-password'"
            />

            <button
              type="button"
              :aria-pressed="showPassword"
              @click="showPassword = !showPassword"
            >
              {{ showPassword ? "Hide" : "Show" }}
            </button>
          </span>
        </FormField>

        <FormField v-if="!isLogin" label="CONFIRM PASSWORD">
          <input
            v-model="confirmation"
            name="confirmation"
            placeholder="Repeat your password"
            type="password"
            autocomplete="new-password"
          />
        </FormField>

        <p v-if="error" class="form-error" role="alert">
          {{ error }}
        </p>

        <p v-if="notice" class="form-notice" role="status">
          {{ notice }}
        </p>

        <AppButton
          class="auth-submit"
          type="submit"
          :disabled="loading"
          :aria-busy="loading"
        >
          {{
            loading
              ? isLogin
                ? "Logging in..."
                : "Creating account..."
              : isLogin
                ? "Log in"
                : "Create account"
          }}
        </AppButton>
      </form>

      <button
        v-if="isLogin"
        class="forgot-button"
        type="button"
        @click="forgotPassword"
      >
        Forgot password?
      </button>

      <p class="auth-switch">
        {{ isLogin ? "Need an account? " : "Already joined? " }}
        <NuxtLink :to="isLogin ? '/register' : '/login'">
          {{ isLogin ? "Sign up" : "Log in" }}
        </NuxtLink>
      </p>

      <p class="prototype-disclaimer">
        Student project. Do not reuse a password you use elsewhere.
      </p>
    </section>
  </main>
</template>
