<script setup lang="ts">
import { storeToRefs } from "pinia";
import { useDestinationStore } from "~/stores/destination";
import {
  toDestinationViewModels,
} from "~/utils/destination-adapter";

useHead({ title: "Explore · Baklay Butuan" });

const route = useRoute();
const destinationStore = useDestinationStore();

const {
  destinations,
  categories,
  total,
  hasMore,
  loading,
  loadingMore,
  error,
} = storeToRefs(destinationStore);

// Search, category and rating are applied by the API.
const results = computed(() =>
  toDestinationViewModels(destinations.value),
);

const queryParam = (key: string) =>
  typeof route.query[key] === "string"
    ? route.query[key]
    : "";

const query = computed(() => queryParam("q"));

const category = ref(
  queryParam("category") || "All",
);

const rating = ref("All");

watch(
  () => route.query,
  () => {
    category.value =
      queryParam("category") || "All";
  },
);

const filters = computed(() => [
  "All",
  ...categories.value.map((item) => item.name),
]);

const ratingOptions = [
  "All",
  { value: "4.5", label: "4.5 and up" },
  { value: "4.7", label: "4.7 and up" },
  { value: "4.9", label: "4.9 and up" },
];

function clearFilters() {
  category.value = "All";
  rating.value = "All";
}

async function loadDestinations() {
  await destinationStore.fetchCategories();

  // A category the API doesn't have (an old link) shows every place.
  const selected =
    category.value === "All"
      ? undefined
      : destinationStore.categoryByName(category.value);

  if (category.value !== "All" && !selected) {
    category.value = "All";
  }

  await destinationStore.fetchDestinations({
    search: query.value,
    categoryId: selected?.id,
    minRating:
      rating.value === "All" ? undefined : Number(rating.value),
  });
}

watch([query, category, rating], loadDestinations);

onMounted(loadDestinations);
</script>

<template>
  <main class="directory-page">
    <section class="page-hero">
      <div class="page-width">
        <p class="eyebrow">DISCOVER BUTUAN</p>
        <h1>Search Results</h1>
        <p>
          Find local places to visit, stay, eat,
          and enjoy throughout Butuan City.
        </p>

        <SearchBox compact :initial-value="query" />
      </div>
    </section>

    <section class="results-section page-width">
      <div class="results-heading">
        <div>
          <p class="eyebrow">PLACES TO EXPLORE</p>

          <h2>
            {{
              query
                ? `Results for “${query}”`
                : "All establishments"
            }}
          </h2>
        </div>

        <span v-if="!loading && !error" aria-live="polite">
          {{ total }} {{ total === 1 ? "place" : "places" }}
        </span>
      </div>

      <div class="results-controls">
        <div
          class="filter-row"
          role="group"
          aria-label="Filter by category"
        >
          <button
            v-for="filter in filters"
            :key="filter"
            :aria-pressed="category === filter"
            :class="
              category === filter
                ? 'filter-button is-active'
                : 'filter-button'
            "
            type="button"
            @click="category = filter"
          >
            {{ filter }}
          </button>
        </div>

        <SelectField
          v-model="rating"
          class="rating-filter"
          label="Minimum rating"
          :options="ratingOptions"
        />

        <button
          class="clear-button"
          :disabled="
            category === 'All' &&
            rating === 'All'
          "
          type="button"
          @click="clearFilters"
        >
          Clear Filters
        </button>
      </div>

      <div
        v-if="loading"
        class="no-results"
        role="status"
      >
        <h3>Loading destinations...</h3>
        <p>Finding places to explore in Butuan.</p>
      </div>

      <div
        v-else-if="error"
        class="no-results"
        role="alert"
      >
        <h3>Unable to load destinations</h3>
        <p>{{ error }}</p>

        <AppButton @click="loadDestinations">
          Try Again
        </AppButton>
      </div>

      <div
        v-else-if="results.length"
        class="results-grid"
      >
        <DestinationResultCard
          v-for="place in results"
          :key="place.id"
          :place="place"
        />
      </div>

      <div
        v-if="!loading && !error && hasMore"
        class="back-actions"
      >
        <AppButton
          variant="secondary"
          :disabled="loadingMore"
          @click="destinationStore.fetchMoreDestinations()"
        >
          {{ loadingMore ? "Loading..." : "Load more places" }}
        </AppButton>
      </div>

      <div v-else class="no-results">
        <span class="no-results-icon">
          <AppIcon name="search" :size="26" />
        </span>

        <h3>No places found</h3>

        <p>
          Try a different establishment name,
          category, or shorter keyword.
        </p>

        <AppButton
          to="/explore"
          @click="clearFilters"
        >
          Browse all places
        </AppButton>
      </div>

      <div class="back-actions">
        <AppButton to="/" variant="secondary">
          ← Back to Home
        </AppButton>
      </div>
    </section>
  </main>
</template>
