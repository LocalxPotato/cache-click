<script lang="ts">
  import { onMount } from "svelte";
  import PocketBase from "pocketbase";
  import { page } from "$app/stores";
  import { goto } from "$app/navigation";
  import {
    fallbackProducts,
    fetchPocketBaseProducts,
    getFallbackReviews,
    type Product,
  } from "$lib/ProductDatabase";
  import ProductCard from "$lib/ProductCard.svelte";
  import ProductDetails from "$lib/ProductDetails.svelte";
  import { session } from "$lib/Session.svelte";
  import { cart } from "$lib/Cart.svelte";

  // Receive data from SvelteKit server-side +page.server.ts load function
  let { data } = $props<{
    data: { products: Product[]; isPbLive: boolean; pbUrl: string };
  }>();

  // Advanced Filters and Sorting states
  let selectedCategory = $state("All");
  let selectedSubCategory = $state("All");
  let maxPrice = $state(1000);
  let minRating = $state(0);
  let sortOption = $state("newest"); // "newest" | "price-asc" | "price-desc" | "rating-desc"
  let isFiltersOpen = $state(false);

  // Svelte 5 Runes for page state
  let selectedProduct = $state<Product | null>(null);
  let searchQuery = $state("");

  // Storefront loading state for shimmering skeletons
  let isLoadingProducts = $state(true);

  // First-time immersive B&W loading setup states
  let isFirstTimeSetup = $state(false);
  let setupProgress = $state(0);
  let setupTotalFiles = $state(0);
  let setupCurrentFileIndex = $state(0);
  let setupCurrentFileName = $state("");
  let setupCurrentFileKbTransferred = $state(0);
  let setupCurrentFileKbTotal = $state(0);
  let setupTotalKbDownloaded = $state(0);
  let setupLogList = $state<string[]>([]);

  function addSetupLog(msg: string) {
    setupLogList = [...setupLogList.slice(-5), msg]; // Keep the last 6 lines of live logs
  }

  const CACHE_NAME = "modus-cache-v1";
  let productsList = $state<Product[]>([]);

  // Telemetry HUD local callbacks
  let activeConnections = $state(0);
  let cachedDescriptions = $state<Record<string, string | Promise<string>>>({});

  // Filter products by category and search query reactively
  let categories = $derived([
    "All",
    ...new Set(productsList.map((p) => p.category)),
  ]);

  let subCategories = $derived.by(() => {
    if (selectedCategory === "All") return [];
    const subset = productsList.filter((p) => p.category === selectedCategory);
    const subs = subset.map((p) => p.subCategory).filter(Boolean) as string[];
    return ["All", ...new Set(subs)];
  });

  // Watch for category change to reset subcategory selection
  $effect(() => {
    const cat = selectedCategory;
    selectedSubCategory = "All";
  });

  let filteredProducts = $derived.by(() => {
    let list = [...productsList];

    // Filter by search query
    if (searchQuery.trim() !== "") {
      const q = searchQuery.toLowerCase();
      list = list.filter((p) => 
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q)
      );
    }

    // Filter by category
    if (selectedCategory !== "All") {
      list = list.filter((p) => p.category === selectedCategory);
    }

    // Filter by subcategory
    if (selectedCategory !== "All" && selectedSubCategory !== "All") {
      list = list.filter((p) => p.subCategory === selectedSubCategory);
    }

    // Filter by max price
    list = list.filter((p) => p.price <= maxPrice);

    // Filter by min rating
    list = list.filter((p) => p.rating >= minRating);

    // Sort options
    if (sortOption === "price-asc") {
      list.sort((a, b) => a.price - b.price);
    } else if (sortOption === "price-desc") {
      list.sort((a, b) => b.price - a.price);
    } else if (sortOption === "rating-desc") {
      list.sort((a, b) => b.rating - a.rating);
    }

    return list;
  });

  // Client-side loader: load the catalog "on the go" with simulated network latencies
  async function loadStorefrontProducts() {
    isLoadingProducts = true;
    try {
      activeConnections += 1;
      const result = await fetchPocketBaseProducts(session.pocketbaseUrl);

      // Strip heavy descriptions and high-res files from listing catalog to minimize fetching
      let tempProducts = result.products.map((p) => ({
        ...p,
        description: "",
        highResImage: "",
      }));

      // Calculate dynamic ratings from reviews if offline/mock fallback
      if (!result.isLive) {
        // Fallback: update ratings from mock fallback reviews
        tempProducts = tempProducts.map(p => {
          const reviews = getFallbackReviews(p.id);
          if (reviews.length > 0) {
            const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
            return {
              ...p,
              rating: Number((sum / reviews.length).toFixed(1))
            };
          }
          return p;
        });
      }

      productsList = tempProducts;
      session.isPbLive = result.isLive;
    } catch (err) {
      console.warn("[Storefront Loader] Client fetch failed, using fallbacks.", err);
      productsList = fallbackProducts.map((p) => {
        const reviews = getFallbackReviews(p.id);
        const rating = reviews.length > 0
          ? Number((reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1))
          : p.rating;
        return {
          ...p,
          description: "",
          highResImage: "",
          rating
        };
      });
      session.isPbLive = false;
    } finally {
      activeConnections -= 1;
    }
  }

  // Reactive Svelte 5 effect to sync selected product with SvelteKit page route search params
  $effect(() => {
    const id = $page.url.searchParams.get("id");
    if (id && productsList.length > 0) {
      const found = productsList.find((p) => p.id === id);
      if (found) {
        selectedProduct = found;
        if (typeof window !== "undefined") {
          window.scrollTo({ top: 0, behavior: "instant" });
        }
        return;
      }
    }
    selectedProduct = null;
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  });

  // Startup: handle routing, client-side fetches, and cache integrity checks
  onMount(async () => {
    // 1. Synchronously inspect cache storage keys on startup to prevent skeleton card glitches
    let isFirstTime = false;
    if (typeof window !== "undefined" && "caches" in window) {
      const cache = await caches.open(CACHE_NAME);
      const keys = await cache.keys();
      if (keys.length === 0) {
        isFirstTime = true;
        isFirstTimeSetup = true; // Mount core setup screen immediately!
      }
    }

    // 2. Fetch products catalog list asynchronously.
    await loadStorefrontProducts();

    // 3. Initiate proper setup flow or direct storefront load
    if (isFirstTime && productsList.length > 0) {
      await performFirstTimeSetup();
    } else {
      isLoadingProducts = false;
    }



    // Custom Svelte events
    document.addEventListener("open-fullscreen-cart", () => {
      goto("/cart");
    });
  });

  // Immersive setup launcher for first-time visits
  async function performFirstTimeSetup() {
    isFirstTimeSetup = true;
    setupProgress = 0;
    setupTotalFiles = productsList.length;
    setupTotalKbDownloaded = 0;
    setupLogList = [];

    addSetupLog("SYSTEM BOOT: Initializing Svelte storefront routing...");
    await new Promise((resolve) => setTimeout(resolve, 800));

    addSetupLog(`SUCCESS: Found ${productsList.length} electronics listings.`);
    addSetupLog("COMMENCING METADATA PRECACHE DOWNLOADS...");
    await new Promise((resolve) => setTimeout(resolve, 600));

    if (typeof window === "undefined" || !("caches" in window)) {
      isFirstTimeSetup = false;
      isLoadingProducts = false;
      return;
    }

    try {
      const cache = await caches.open(CACHE_NAME);

      for (let i = 0; i < productsList.length; i++) {
        const product = productsList[i];
        setupCurrentFileIndex = i + 1;
        setupCurrentFileName = product.title;
        setupCurrentFileKbTransferred = 0;
        setupCurrentFileKbTotal = 0;

        addSetupLog(`GET ${product.lowResImage.substring(0, 50)}...`);

        const response = await fetch(product.lowResImage);
        if (!response.ok) throw new Error("Precache file stream failure");

        const contentLengthHeader = response.headers.get("content-length");
        const contentLength = contentLengthHeader
          ? parseInt(contentLengthHeader, 10)
          : 0;
        setupCurrentFileKbTotal = Math.round(contentLength / 1024) || 28;

        if (!response.body) {
          const blob = await response.blob();
          const sizeKb = blob.size / 1024;
          setupCurrentFileKbTransferred = Math.round(sizeKb);
          setupTotalKbDownloaded += sizeKb;
          await cache.put(product.lowResImage, new Response(blob));
          addSetupLog(`200 OK - ${product.title} (${sizeKb.toFixed(1)} KB) Cached`);
          setupProgress = Math.round(((i + 1) / productsList.length) * 100);
          continue;
        }

        const reader = response.body.getReader();
        const chunks: Uint8Array[] = [];
        let bytesLoaded = 0;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          bytesLoaded += value.length;
          setupCurrentFileKbTransferred = Math.round(bytesLoaded / 1024);
          setupProgress = Math.round(
            (i / productsList.length +
              bytesLoaded / (contentLength || 28000) / productsList.length) *
              100,
          );
        }

        const blob = new Blob(chunks as BlobPart[]);
        const finalSizeKb = blob.size / 1024;
        setupTotalKbDownloaded += finalSizeKb;

        await cache.put(
          product.lowResImage,
          new Response(blob, {
            headers: response.headers,
            status: response.status,
            statusText: response.statusText,
          }),
        );

        addSetupLog(`200 OK - ${product.title} (${finalSizeKb.toFixed(1)} KB) [disk cache]`);
        setupProgress = Math.round(((i + 1) / productsList.length) * 100);

        // Artificial delay for smooth aesthetic progress feedback
        await new Promise((resolve) => setTimeout(resolve, 120));
      }

      addSetupLog("ALL CACHED ASSETS WARMED SUCCESSFULLY.");
      addSetupLog("FIRST-TIME INITIALIZATION COMPLETED.");
      
      // Dispatch custom cache sync event to layout UI
      document.dispatchEvent(new CustomEvent("reseed-ui-verify"));
      
      await new Promise((resolve) => setTimeout(resolve, 1000));
    } catch (err) {
      console.error("First-time setup failed", err);
      addSetupLog(`ERROR: Precaching bypassed due to offline connection.`);
      await new Promise((resolve) => setTimeout(resolve, 1000));
    } finally {
      isFirstTimeSetup = false;
      isLoadingProducts = false;
    }
  }

  // Hover Action: Prefetch product details description in the background
  async function handleHoverPrefetch(id: string) {
    if (cachedDescriptions[id]) return;

    const product = productsList.find((p: Product) => p.id === id);
    if (!product) return;

    activeConnections += 1;
    const prefetchPromise = (async () => {
      let resolvedDesc = "";
      try {
        const pb = new PocketBase(session.pocketbaseUrl);
        const record = await pb.collection("products").getOne(id);
        resolvedDesc = record.description || "";
      } catch (err) {
        const fallback = fallbackProducts.find(p => p.id === id);
        resolvedDesc = fallback?.description || "";
      }
      return resolvedDesc;
    })();

    cachedDescriptions[id] = prefetchPromise;

    try {
      const desc = await prefetchPromise;
      cachedDescriptions[id] = desc;
    } catch (err) {
      delete cachedDescriptions[id];
    } finally {
      activeConnections -= 1;
    }
  }

  function handleSelectProduct(product: Product) {
    if (typeof window !== "undefined") {
      goto(`?id=${product.id}`, { replaceState: false, noScroll: true });
    }
  }

  function handleBack() {
    if (typeof window !== "undefined") {
      goto(`?`, { replaceState: false, noScroll: true });
    }
  }

  function handleDownloadProgress(bytes: number, name: string) {
    // Shared telemetry updates (handled by PerformanceHUD in layout via callbacks or events if needed)
  }

  function handleRecordTelemetry(metrics: any) {
    // Local telemetry record logic
  }
</script>

<!-- FIRST TIME BOOT SCREEN OVERLAY -->
{#if isFirstTimeSetup}
  <div class="setup-overlay fade-in">
    <div class="setup-modal glass">
      <div class="setup-header">
        <span class="logo-symbol">M</span>
        <h3>MODUS // INITIALIZING CATALOG</h3>
      </div>

      <div class="setup-body">
        <p class="setup-tagline">
          Welcome to Modus. Syncing dynamic PocketBase backend schemas
          and warming catalog cache buffers. Preparing premium black-and-white
          asset pipelines...
        </p>

        <!-- Live File Downloading Indicator -->
        <div class="downloading-status-box glass">
          <div class="status-top-row">
            <span class="status-title"
              >Downloading: <strong class="value-highlight"
                >{setupCurrentFileName || "Catalog Assets"}</strong
              ></span
            >
            <span class="status-count"
              >{setupCurrentFileIndex} of {setupTotalFiles} files</span
            >
          </div>
          <div class="status-size-row">
            <span
              >Transfer: <strong class="value-highlight"
                >{setupCurrentFileKbTransferred} KB</strong
              >
              / {setupCurrentFileKbTotal} KB</span
            >
            <span
              >Total Size: <strong class="value-highlight"
                >{setupTotalKbDownloaded.toFixed(1)} KB</strong
              ></span
            >
          </div>
        </div>

        <!-- Custom Progress Bar -->
        <div class="setup-progress-wrapper">
          <div class="progress-track">
            <div class="progress-fill" style="width: {setupProgress}%;"></div>
          </div>
          <div class="progress-details">
            <span>PRECACHE INITIALIZATION STATUS</span>
            <span class="percentage">{setupProgress}%</span>
          </div>
        </div>

        <!-- Live Developer Logs Box (DevTools Style) -->
        <div class="devtools-logs-box">
          <div class="logs-header">
            <span>CORE TELEMETRY LOGGER</span>
            <span class="pulsing-record-dot"></span>
          </div>
          <div class="logs-list">
            {#each setupLogList as log, idx (idx)}
              <div class="log-line">
                <span class="log-timestamp">&gt;&gt;</span>
                <span class="log-text">{log}</span>
              </div>
            {/each}
          </div>
        </div>
      </div>
    </div>
  </div>
{/if}

{#if !selectedProduct}
  <!-- HERO SECTOR -->
  <section class="hero-section fade-in">
    <h1 class="hero-title"><span class="glow-text">MODUS</span></h1>
    <p class="hero-subtitle">
      An ultra-low latency, premium minimal e-commerce experience. Optimized
      with client-side listing grid skeletons, instant details navigation,
      and progressive 1600p original file downloads.
    </p>
  </section>

  <!-- MINIMAL SEARCH BAR WITH FLANKED FILTERS TOGGLE -->
  <div class="search-bar-container fade-in">
    <div class="search-input-wrapper glass">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="search-icon"
        ><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
      <input
        type="text"
        placeholder="Search our premium catalog..."
        class="search-input"
        bind:value={searchQuery}
      />
      {#if searchQuery}
        <button
          class="clear-search-btn"
          onclick={() => (searchQuery = "")}
          title="Clear Search"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            ><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
      {/if}
    </div>

    <button
      class="filters-toggle-btn glass"
      class:active={isFiltersOpen}
      onclick={() => (isFiltersOpen = !isFiltersOpen)}
      title="Toggle Advanced Filters"
    >
      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-sliders"><line x1="4" y1="21" x2="4" y2="14"></line><line x1="4" y1="10" x2="4" y2="3"></line><line x1="12" y1="21" x2="12" y2="12"></line><line x1="12" y1="8" x2="12" y2="3"></line><line x1="20" y1="21" x2="20" y2="16"></line><line x1="20" y1="12" x2="20" y2="3"></line><line x1="1" y1="14" x2="7" y2="14"></line><line x1="9" y1="8" x2="15" y2="8"></line><line x1="17" y1="16" x2="23" y2="16"></line></svg>
      <span>FILTERS</span>
    </button>
  </div>

  <!-- EXPANDING GLASSMORPHIC ADVANCED FILTERS PANEL -->
  {#if isFiltersOpen}
    <div class="filters-panel glass fade-in">
      <div class="filters-grid">
        <!-- Category Filter -->
        <div class="filter-group">
          <label class="filter-label" for="category-select">CATEGORY</label>
          <select id="category-select" class="filter-select glass" bind:value={selectedCategory}>
            {#each categories as category (category)}
              <option value={category}>{category.toUpperCase()}</option>
            {/each}
          </select>
        </div>

        {#if selectedCategory !== "All" && subCategories.length > 1}
          <!-- Sub-Category Filter -->
          <div class="filter-group fade-in">
            <label class="filter-label" for="sub-category-select">SUB-CATEGORY</label>
            <select id="sub-category-select" class="filter-select glass" bind:value={selectedSubCategory}>
              {#each subCategories as sub (sub)}
                <option value={sub}>{sub.toUpperCase()}</option>
              {/each}
            </select>
          </div>
        {/if}

        <!-- Price Range Filter -->
        <div class="filter-group">
          <label class="filter-label" for="price-range">MAX PRICE: ${maxPrice}</label>
          <div class="range-container">
            <input
              type="range"
              id="price-range"
              min="0"
              max="1000"
              step="50"
              class="filter-range"
              bind:value={maxPrice}
            />
            <div class="range-labels">
              <span>$0</span>
              <span>$1000</span>
            </div>
          </div>
        </div>

        <!-- Min Rating Filter -->
        <div class="filter-group">
          <label class="filter-label" for="rating-select">MINIMUM RATING</label>
          <select id="rating-select" class="filter-select glass" bind:value={minRating}>
            <option value={0}>ALL RATINGS</option>
            <option value={4}>4.0+ STARS</option>
            <option value={4.5}>4.5+ STARS</option>
            <option value={4.8}>4.8+ STARS</option>
          </select>
        </div>

        <!-- Sort Sorting options -->
        <div class="filter-group">
          <label class="filter-label" for="sort-select">SORT BY</label>
          <select id="sort-select" class="filter-select glass" bind:value={sortOption}>
            <option value="newest">NEWEST ARRIVALS</option>
            <option value="price-asc">PRICE: LOW TO HIGH</option>
            <option value="price-desc">PRICE: HIGH TO LOW</option>
            <option value="rating-desc">RATING: HIGH TO LOW</option>
          </select>
        </div>
      </div>

      <!-- Reset Button -->
      <div class="filters-actions">
        <button
          class="reset-filters-btn glass"
          onclick={() => {
            selectedCategory = "All";
            selectedSubCategory = "All";
            maxPrice = 1000;
            minRating = 0;
            sortOption = "newest";
          }}
        >
          RESET ALL CRITERIA
        </button>
      </div>
    </div>
  {/if}

  <!-- PRODUCTS GRID / SKELETONS -->
  {#if isLoadingProducts}
    <div class="products-grid">
      {#each Array(8) as _, idx (idx)}
        <div class="grid-item">
          <ProductCard skeleton={true} />
        </div>
      {/each}
    </div>
  {:else if filteredProducts.length > 0}
    <div class="products-grid fade-in">
      {#each filteredProducts as product (product.id)}
        <div class="grid-item">
          <ProductCard
            {product}
            isPrefetched={!!cachedDescriptions[product.id]}
            onHoverPrefetch={handleHoverPrefetch}
            onSelect={handleSelectProduct}
          />
        </div>
      {/each}
    </div>
  {:else}
    <!-- Elegant empty search state -->
    <div class="empty-search-state glass fade-in">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="36"
        height="36"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="empty-search-icon"
        ><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
      <h4>No items matched your search</h4>
      <p>
        We couldn't find anything matching "{searchQuery}". Try searching
        for another product category or device.
      </p>
      <button
        class="clear-search-action glass"
        onclick={() => (searchQuery = "")}>Clear Search Query</button
      >
    </div>
  {/if}
{:else}
  <!-- DETAILED ITEM SECTION -->
  <ProductDetails
    product={selectedProduct}
    pocketbaseUrl={session.pocketbaseUrl}
    imageDelay={0}
    descriptionDelay={0}
    {cachedDescriptions}
    onBack={handleBack}
    onRecordTelemetry={handleRecordTelemetry}
    onDownloadProgress={handleDownloadProgress}
    currentUser={session.currentUser}
  />
{/if}

<style>
  /* Advanced Search & Flanked Filters Toggle */
  .search-bar-container {
    width: 100%;
    max-width: 600px;
    margin: 0 auto 32px auto;
    display: flex;
    gap: 12px;
    align-items: center;
    box-sizing: border-box;
  }

  .search-input-wrapper {
    display: flex;
    align-items: center;
    padding: 10px 18px;
    background: rgba(128, 128, 128, 0.02);
    border: 1px solid var(--border-glass);
    border-radius: 24px;
    transition: var(--transition-fast);
    flex-grow: 1;
    height: 44px;
    box-sizing: border-box;
  }

  .search-input-wrapper:focus-within {
    border-color: var(--border-glow);
    background: rgba(128, 128, 128, 0.05);
  }

  .search-icon {
    color: var(--text-muted);
    margin-right: 12px;
    flex-shrink: 0;
  }

  .search-input {
    width: 100%;
    background: transparent;
    border: none;
    outline: none;
    color: var(--text-primary);
    font-size: 0.88rem;
    font-family: var(--font-body);
  }

  .search-input::placeholder {
    color: var(--text-muted);
  }

  .clear-search-btn {
    background: transparent;
    border: none;
    color: var(--text-muted);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    margin-left: 8px;
    flex-shrink: 0;
    transition: var(--transition-fast);
  }

  .clear-search-btn:hover {
    color: var(--text-primary);
  }

  .filters-toggle-btn {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 18px;
    height: 44px;
    background: rgba(255, 255, 255, 0.02);
    border: 1px solid var(--border-glass);
    color: var(--text-secondary);
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    border-radius: 22px;
    cursor: pointer;
    transition: var(--transition-fast);
    flex-shrink: 0;
  }

  .filters-toggle-btn:hover {
    color: #ffffff;
    border-color: #ffffff;
    background: rgba(255, 255, 255, 0.05);
  }

  .filters-toggle-btn.active {
    background: #ffffff;
    color: #000000;
    border-color: #ffffff;
    box-shadow: 0 0 10px rgba(255, 255, 255, 0.2);
  }

  /* Glassmorphic Advanced Filters Panel */
  .filters-panel {
    width: 100%;
    max-width: 600px;
    margin: -16px auto 32px auto;
    padding: 24px;
    background: rgba(10, 10, 10, 0.8) !important;
    border: 1px solid var(--border-glass) !important;
    border-radius: 12px;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
    text-align: left;
    box-sizing: border-box;
  }

  .filters-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 20px;
  }

  .filter-group {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .filter-label {
    font-size: 0.62rem;
    font-weight: 700;
    color: var(--text-muted);
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }

  .filter-select {
    padding: 10px 14px;
    background: rgba(255, 255, 255, 0.02) !important;
    border: 1px solid var(--border-glass) !important;
    color: var(--text-primary) !important;
    font-size: 0.8rem;
    font-weight: 600;
    border-radius: 6px;
    cursor: pointer;
    outline: none;
    transition: var(--transition-fast);
  }

  .filter-select:hover, .filter-select:focus {
    border-color: #ffffff;
    background: rgba(255, 255, 255, 0.04) !important;
  }

  .filter-select option {
    background: #121212 !important;
    color: #ffffff !important;
  }

  /* Range Slider */
  .range-container {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .filter-range {
    -webkit-appearance: none;
    appearance: none;
    width: 100%;
    height: 4px;
    border-radius: 2px;
    background: rgba(255, 255, 255, 0.1);
    outline: none;
    cursor: pointer;
  }

  .filter-range::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: #ffffff;
    border: 1px solid #000000;
    box-shadow: 0 0 5px rgba(255, 255, 255, 0.8);
    transition: transform 0.1s ease;
  }

  .filter-range::-webkit-slider-thumb:hover {
    transform: scale(1.25);
  }

  .range-labels {
    display: flex;
    justify-content: space-between;
    font-size: 0.65rem;
    color: var(--text-muted);
    font-weight: 600;
  }

  .filters-actions {
    display: flex;
    justify-content: flex-end;
    margin-top: 20px;
    padding-top: 16px;
    border-top: 1px solid rgba(255, 255, 255, 0.05);
  }

  .reset-filters-btn {
    padding: 8px 16px;
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    color: var(--text-secondary);
    cursor: pointer;
    border-radius: 4px;
  }

  .reset-filters-btn:hover {
    color: #ffffff;
    border-color: #ffffff;
    background: rgba(255, 255, 255, 0.05);
  }

  .hero-section {
    text-align: center;
    margin-bottom: 24px;
    max-width: 720px;
    align-self: center;
  }

  .hero-title {
    font-size: 3.2rem;
    font-weight: 700;
    line-height: 1.1;
    margin-bottom: 16px;
    letter-spacing: -0.03em;
  }

  .hero-subtitle {
    font-size: 0.95rem;
    color: var(--text-secondary);
    line-height: 1.6;
  }

  .products-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 24px;
    width: 100%;
  }

  .grid-item {
    display: flex;
    width: 100%;
  }

  .empty-search-state {
    width: 100%;
    padding: 60px 40px;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background: rgba(128, 128, 128, 0.01);
    border: 1px solid var(--border-glass);
    border-radius: 12px;
    margin-top: 10px;
    box-sizing: border-box;
  }

  .empty-search-icon {
    color: var(--text-muted);
    margin-bottom: 16px;
  }

  .empty-search-state h4 {
    font-size: 1.15rem;
    font-weight: 600;
    margin-bottom: 8px;
    color: var(--text-primary);
  }

  .empty-search-state p {
    font-size: 0.85rem;
    color: var(--text-secondary);
    max-width: 400px;
    margin-bottom: 24px;
    line-height: 1.5;
  }

  .clear-search-action {
    background: rgba(128, 128, 128, 0.02);
    border: 1px solid var(--border-glass);
    color: var(--text-secondary);
    padding: 8px 20px;
    font-size: 0.78rem;
    font-weight: 600;
    border-radius: 8px;
    cursor: pointer;
    transition: var(--transition-fast);
  }

  .clear-search-action:hover {
    color: var(--text-primary);
    border-color: var(--border-glow);
    background: rgba(128, 128, 128, 0.05);
  }

  /* Immersive Setup Loader Styling */
  .setup-overlay {
    position: fixed;
    inset: 0;
    z-index: 10000;
    background: var(--bg-main);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    backdrop-filter: blur(40px);
    -webkit-backdrop-filter: blur(40px);
  }

  .setup-modal {
    width: 100%;
    max-width: 520px;
    background: var(--bg-card);
    border: 1px solid var(--border-glass);
    border-radius: 16px;
    overflow: hidden;
    padding: 32px;
    box-shadow: var(--shadow-neon-hover);
    box-sizing: border-box;
  }

  .setup-header {
    display: flex;
    align-items: center;
    gap: 12px;
    border-bottom: 1px solid var(--border-glass);
    padding-bottom: 16px;
    margin-bottom: 20px;
  }

  .setup-header h3 {
    font-size: 0.8rem;
    font-weight: 700;
    letter-spacing: 0.15em;
    color: var(--text-primary);
  }

  .setup-tagline {
    font-size: 0.82rem;
    color: var(--text-secondary);
    line-height: 1.5;
    margin-bottom: 24px;
  }

  .downloading-status-box {
    background: rgba(128, 128, 128, 0.02);
    border: 1px solid var(--border-glass);
    padding: 16px;
    border-radius: 8px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-bottom: 24px;
    text-align: left;
    box-sizing: border-box;
  }

  .status-top-row,
  .status-size-row {
    display: flex;
    justify-content: space-between;
    font-size: 0.72rem;
    color: var(--text-secondary);
  }

  .status-title {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 70%;
  }

  .setup-progress-wrapper {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 24px;
  }

  .progress-track {
    width: 100%;
    height: 6px;
    background: var(--border-glass);
    border-radius: 3px;
    overflow: hidden;
  }

  .progress-fill {
    height: 100%;
    background: var(--text-primary);
    box-shadow: 0 0 8px var(--text-primary);
    transition: width 0.15s ease-out;
  }

  .progress-details {
    display: flex;
    justify-content: space-between;
    font-size: 0.62rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: var(--text-muted);
  }

  .progress-details .percentage {
    color: var(--text-primary);
  }

  .devtools-logs-box {
    background: #080808;
    border: 1px solid var(--border-glass);
    border-radius: 8px;
    font-family: monospace;
    overflow: hidden;
  }

  .devtools-logs-box .logs-header {
    background: rgba(255, 255, 255, 0.02);
    border-bottom: 1px solid var(--border-glass);
    padding: 8px 12px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 0.6rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    color: var(--text-muted);
  }

  .pulsing-record-dot {
    width: 6px;
    height: 6px;
    background: var(--text-primary);
    border-radius: 50%;
    animation: flash 1s infinite alternate;
  }

  .logs-list {
    padding: 12px;
    height: 140px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    overflow-y: auto;
    text-align: left;
    box-sizing: border-box;
  }

  .log-line {
    display: flex;
    gap: 8px;
    font-size: 0.68rem;
    line-height: 1.4;
  }

  .log-timestamp {
    color: var(--text-muted);
    flex-shrink: 0;
  }

  .log-text {
    color: var(--text-secondary);
    word-break: break-all;
    white-space: pre-wrap;
  }

  @media (max-width: 1100px) {
    .products-grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  @media (max-width: 800px) {
    .products-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 600px) {
    .hero-title {
      font-size: 2.0rem;
    }
    .search-bar-container {
      margin-bottom: 24px;
      flex-direction: column;
      align-items: stretch;
      gap: 8px;
    }
    .search-input-wrapper {
      width: 100%;
    }
    .filters-toggle-btn {
      width: 100%;
      justify-content: center;
    }
    .filters-grid {
      grid-template-columns: 1fr;
      gap: 16px;
    }
    .filters-panel {
      padding: 16px;
    }
  }

  @media (max-width: 500px) {
    .products-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }
  }

  @media (max-width: 360px) {
    .hero-title {
      font-size: 1.7rem; /* Shrink title even further on very narrow viewports to avoid any clipping */
    }
  }
</style>
