<script setup lang="ts">
import { useDestinationService } from "~/services/destination.service";
import { toDestinationViewModels } from "~/utils/destination-adapter";
import type { DestinationViewModel } from "~/types";

// Destination search with live suggestions from the API. Submitting opens the
// Explore page.
const props = withDefaults(defineProps<{ initialValue?: string; compact?: boolean }>(), {
  initialValue: "",
  compact: false,
});

const service = useDestinationService();
const matches = ref<DestinationViewModel[]>([]);
const loading = ref(false);
const error = ref(false);
const query = ref(props.initialValue);
const open = ref(false);
let lastSearch: string | null = null;
let requestVersion = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

watch(
  () => props.initialValue,
  (value) => {
    query.value = value;
  },
);

async function loadSuggestions() {
  const search = query.value.trim().slice(0, 100);
  if (search === lastSearch && !error.value) return;

  const version = ++requestVersion;
  loading.value = true;
  error.value = false;
  try {
    const result = await service.listDestinations({
      search,
      limit: search ? 5 : 4,
    });
    if (version !== requestVersion) return;
    matches.value = toDestinationViewModels(result.items);
    lastSearch = search;
  } catch {
    if (version === requestVersion) error.value = true;
  } finally {
    if (version === requestVersion) loading.value = false;
  }
}

// Wait for a pause in typing before asking the API.
function scheduleSuggestions() {
  clearTimeout(timer);
  timer = setTimeout(() => void loadSuggestions(), 250);
}

onBeforeUnmount(() => {
  clearTimeout(timer);
  requestVersion++;
});

function submit() {
  navigateTo(`/explore?q=${encodeURIComponent(query.value.trim())}`);
  open.value = false;
}

function choose(name: string) {
  query.value = name;
  open.value = false;
}

function onInput() {
  open.value = true;
  scheduleSuggestions();
}

// Hide the suggestions when focus leaves the search box.
function onFocusOut(event: FocusEvent) {
  const next = event.relatedTarget as Node | null;
  if (!next || !(event.currentTarget as HTMLElement).contains(next)) open.value = false;
}
</script>

<template>
  <div
    :class="['search-combobox', { 'search-combobox--compact': compact }]"
    @focusout="onFocusOut"
    @keydown.esc="open = false"
  >
    <form class="search-bar" @submit.prevent="submit">
      <AppIcon name="search" :size="22" />
      <input
        v-model="query"
        aria-autocomplete="list"
        aria-controls="establishment-suggestions"
        :aria-expanded="open"
        aria-label="Search Butuan"
        placeholder="Search tourist spots, hotels, cafés, restaurants..."
        role="combobox"
        type="search"
        @focus="onInput"
        @input="onInput"
      />
      <button type="submit" aria-label="Submit search">Search</button>
    </form>
    <div v-if="open" id="establishment-suggestions" class="suggestions" role="listbox">
      <div v-if="loading" class="suggestion-empty" role="status">Loading suggestions...</div>
      <div v-else-if="error" class="suggestion-empty" role="alert">Suggestions unavailable. Search can still be submitted.</div>
      <template v-else-if="matches.length">
        <button
          v-for="place in matches"
          :key="place.id"
          class="suggestion"
          role="option"
          type="button"
          @mousedown.prevent
          @click="choose(place.name)"
        >
          <span class="suggestion-icon">
            <AppIcon :name="categoryIcon(place.category)" :size="18" />
          </span>
          <span>
            <strong>{{ place.name }}</strong>
            <small>{{ place.category }} · Butuan City</small>
          </span>
        </button>
      </template>
      <div v-else class="suggestion-empty">
        <AppIcon name="search" :size="20" />
        <span>
          <strong>No establishments found</strong>
          <small>Try another name or category.</small>
        </span>
      </div>
    </div>
  </div>
</template>
