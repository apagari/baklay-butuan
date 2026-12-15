
import { storeToRefs } from "pinia";
import type { Profile } from "~/types";
import type {
  LoginPayload,
  RegisterPayload,
} from "~/types/auth";

export function useSession() {
  const authStore = useAuthStore();

  const {
    currentUser,
    isAuthenticated,
    isClient,
    isEstablishment,
    loading,
    error,
  } = storeToRefs(authStore);

  const user = useUserState();
  // Name and photo come from the account as the API returns it.
  const profile = computed<Profile>(() => ({ name: currentUser.value?.name ?? "" }));
  const profileImage = computed(() => currentUser.value?.profilePhoto ?? "");

  const displayName = computed(
    () => currentUser.value?.name ?? ""
  );

  const role = computed(
    () => currentUser.value?.role ?? null
  );

  async function signIn(payload: LoginPayload) {
    return await authStore.login(payload);
  }

  async function register(payload: RegisterPayload) {
    return await authStore.register(payload);
  }

  function logout() {
    authStore.logout();
    removeItem(storageKeys.user);

    try {
      sessionStorage.removeItem(storageKeys.user);
    } catch {
      // Browser storage may be unavailable.
    }
  }

  /** Saves a new name. Returns false when the API refused it (see error). */
  async function updateProfile(nextProfile: Profile) {
    if (!isAuthenticated.value) return false;
    return Boolean(await authStore.updateProfile({ name: nextProfile.name }));
  }

  const uploadProfilePhoto = (file: File) => authStore.uploadProfilePhoto(file);
  const changePassword = (current: string, next: string) => authStore.changePassword(current, next);
  const deleteAccount = () => authStore.deleteAccount();

  return {
    user,
    currentUser,
    role,
    profile,
    profileImage,
    displayName,
    isAuthenticated,
    isClient,
    isEstablishment,
    loading,
    error,
    signIn,
    register,
    logout,
    updateProfile,
    uploadProfilePhoto,
    changePassword,
    deleteAccount,
  };
}
