<script lang="ts">
  import { untrack } from "svelte";
  import PocketBase from "pocketbase";
  import { 
    fallbackProducts, 
    type Product, 
    type Review, 
    type ReviewHistoryEntry,
    getFallbackSpecifications, 
    getFallbackReviews 
  } from "./ProductDatabase";
  import ProductCard from "./ProductCard.svelte";
  import { cart } from "./Cart.svelte";

  // Selected Option States
  let selectedColor = $state("");
  let selectedSize = $state("");

  function getColorHex(colorName: string): string {
    const name = colorName.toLowerCase();
    if (name.includes("black")) return "#121212";
    if (name.includes("white")) return "#ffffff";
    if (name.includes("gray") || name.includes("silver") || name.includes("titanium")) return "#707070";
    if (name.includes("lab") || name.includes("monochrome")) return "#444444";
    return "#888888"; // fallback gray
  }

  // Svelte 5 props
  let {
    product,
    pocketbaseUrl = "http://127.0.0.1:8090",
    imageDelay = 0,
    descriptionDelay = 0,
    cachedDescriptions = {},
    currentUser = null,
    onBack,
    onRecordTelemetry = () => {},
    onDownloadProgress = () => {}
  } = $props<{
    product: Product;
    pocketbaseUrl?: string;
    imageDelay: number;
    descriptionDelay: number;
    cachedDescriptions: Record<string, string | Promise<string>>;
    currentUser?: any;
    onBack: () => void;
    onRecordTelemetry: (metrics: { delay?: number; bandwidthSaved?: number; reqCountDelta?: number }) => void;
    onDownloadProgress: (bytes: number, name: string) => void;
  }>();

  // Local state
  let description = $state<string | null>(null);
  let isDescriptionLoading = $state(true);
  
  let highResLoaded = $state(false);
  let highResLoading = $state(false);
  let displayHighRes = $state(false);
  let highResSrc = $state<string | null>(null);

  let isLightboxOpen = $state(false);
  let highResProgress = $state(0);
  let highResLoadedBytes = $state(0);
  let highResTotalBytes = $state(0);
  let isSimulatingLatency = $state(false);

  // Reviews local state
  let reviews = $state<Review[]>([]);
  let isReviewsLoading = $state(true);

  // Reviews filtering state
  let reviewFilter = $state<number | null>(null);

  // Sentiment analytics helper
  function calculateSentiment(reviewsList: Review[]) {
    const positiveWords = ["amazing", "premium", "love", "perfect", "smooth", "excellent", "great", "good", "best", "high-quality", "sleek", "beautiful", "fast", "satisfied", "happy", "clean", "minimal", "nice", "stunning", "fantastic"];
    const criticalWords = ["slow", "heavy", "bad", "poor", "disappointed", "worst", "broken", "expensive", "loud", "hot", "low-quality", "clunky", "issue", "bug", "delayed", "fail", "hard", "rough", "noisy", "scratched"];
    
    let posCount = 0;
    let negCount = 0;
    
    reviewsList.forEach(r => {
      const comment = (r.comment || "").toLowerCase();
      positiveWords.forEach(w => {
        const regex = new RegExp(`\\b${w}\\b`, 'g');
        const matches = comment.match(regex);
        if (matches) posCount += matches.length;
      });
      criticalWords.forEach(w => {
        const regex = new RegExp(`\\b${w}\\b`, 'g');
        const matches = comment.match(regex);
        if (matches) negCount += matches.length;
      });
    });
    
    let score = 50;
    let grade = "NEUTRAL";
    
    if (posCount > 0 || negCount > 0) {
      score = Math.round((posCount / (posCount + negCount)) * 100);
      if (score >= 70) grade = "POSITIVE";
      else if (score <= 40) grade = "CRITICAL";
    }
    
    return { score, grade, posCount, negCount };
  }

  // Derived filtered reviews list
  let filteredReviews = $derived(
    reviewFilter === null ? reviews : reviews.filter(r => r.rating === reviewFilter)
  );

  // Derived sentiment analytics state to avoid @const invalid placements in elements
  let sentimentAnalytics = $derived(calculateSentiment(reviews));

  // Review form states
  let isReviewFormOpen = $state(false);
  let reviewRating = $state(5);
  let reviewComment = $state("");
  let reviewFiles = $state<File[]>([]);
  let reviewPreviews = $state<string[]>([]);
  let reviewError = $state<string | null>(null);
  let isReviewSubmitting = $state(false);

  // Active user's existing review (if any)
  let userExistingReview = $derived(
    currentUser && reviews.find(r => r.user === currentUser.id)
  );

  // Edit history expand state tracker (tracks review ID -> boolean)
  let expandedHistories = $state<Record<string, boolean>>({});

  // Dynamic suggested products computed state (Category-Prioritized & Newest-First)
  let suggestedProducts = $derived.by(() => {
    if (!product) return [];
    
    // Filter out current active product
    const otherProducts = fallbackProducts.filter(p => p.id !== product.id);
    
    // 1. Same category products
    const sameCategory = otherProducts.filter(p => p.category === product.category);
    
    // 2. Different category products
    const diffCategory = otherProducts.filter(p => p.category !== product.category);
    
    // Merge, placing same category first, then latest overall
    const combined = [...sameCategory, ...diffCategory];
    
    // Return exactly 4 items
    return combined.slice(0, 4);
  });

  // Calculate rating dynamically based on reviews
  let displayRating = $derived.by(() => {
    if (reviews.length === 0) return product.rating;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return parseFloat((sum / reviews.length).toFixed(1));
  });

  function formatBytes(bytes: number): string {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      isLightboxOpen = false;
    }
  }

  // Base preview image source (reacts to selectedColor/selectedSize)
  let activeLowResSrc = $derived.by(() => {
    if (product) {
      if (selectedColor && product.variantImages && product.variantImages[selectedColor]) {
        return product.variantImages[selectedColor].lowRes;
      }
      // Fallback check on mock dataset
      const fallback = fallbackProducts.find((p) => p.id === product.id);
      if (selectedColor && fallback?.variantImages && fallback.variantImages[selectedColor]) {
        return fallback.variantImages[selectedColor].lowRes;
      }
      return product.lowResImage;
    }
    return "";
  });

  // Trigger loading when product changes
  $effect(() => {
    if (product) {
      untrack(() => {
        resetState();
        loadDescription();
        loadReviews();

        // Initialize color and size selection dynamically
        selectedColor = product.colors && product.colors.length > 0 ? product.colors[0] : "";
        selectedSize = product.sizes && product.sizes.length > 0 ? product.sizes[0] : "";
      });
    }
  });

  // Trigger high-res image reload when the selected color changes
  $effect(() => {
    const color = selectedColor;
    if (product) {
      untrack(() => {
        // Clean up previous blob URL to prevent memory leaks!
        if (highResSrc && highResSrc.startsWith("blob:")) {
          URL.revokeObjectURL(highResSrc);
        }
        
        // Reset image loading states
        highResLoaded = false;
        highResLoading = false;
        displayHighRes = false;
        highResProgress = 0;
        highResSrc = null;

        loadHighResImage();
      });
    }
  });

  function resetState() {
    description = null;
    isDescriptionLoading = true;
    highResLoaded = false;
    highResLoading = false;
    displayHighRes = false;
    highResProgress = 0;
    highResLoadedBytes = 0;
    highResTotalBytes = 0;
    isSimulatingLatency = false;
    if (highResSrc) {
      URL.revokeObjectURL(highResSrc);
      highResSrc = null;
    }
  }

  async function fetchWithProgress(
    url: string,
    onProgress: (loaded: number, total: number) => void
  ): Promise<Response> {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch ${url}`);
    }
    const contentLengthHeader = response.headers.get("content-length");
    const total = contentLengthHeader ? parseInt(contentLengthHeader, 10) : 0;

    if (!response.body) {
      onProgress(total, total);
      return response;
    }

    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let loaded = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      loaded += value.length;
      onProgress(loaded, total);
    }
    const blob = new Blob(chunks as BlobPart[]);
    return new Response(blob, {
      headers: response.headers,
      status: response.status,
      statusText: response.statusText
    });
  }

  async function loadDescription() {
    if (!product) return;

    // 1. Check if description is already cached as a clean resolved string
    const cached = cachedDescriptions[product.id];
    if (cached && typeof cached === "string") {
      description = cached;
      isDescriptionLoading = false;
      // Record cached hit telemetry
      onRecordTelemetry({ delay: 0, bandwidthSaved: 0.8, reqCountDelta: 0 }); // saved 0.8KB of description metadata
      return;
    }

    // 2. If it is currently prefetching in the background (i.e. cached is a Promise),
    // we prioritize this request by racing the prefetch promise against a prioritized 0ms simulated delay database fetch!
    // This guarantees we get the description immediately (0ms simulated delay) rather than waiting for the 3G throttle.
    // If the prefetch promise is already nearly complete, we might even resolve instantly!
    isDescriptionLoading = true;
    onRecordTelemetry({ reqCountDelta: 1 });
    const startTime = performance.now();

    let resolvedDesc = "";
    try {
      if (!product) return;
      const productId = product.id;
      const productTitle = product.title;

      // Prioritized Fetch: 0ms simulated delay query
      const prioritizedFetch = (async () => {
        const pb = new PocketBase(pocketbaseUrl);
        const record = await pb.collection("products").getOne(productId);
        return record.description || "";
      })();

      if (cached && typeof (cached as any).then === "function") {
        console.log(`[Details Priority Engine] Racing active prefetch promise against prioritized 0ms fetch for: ${productTitle}`);
        
        // Wrap the prefetch promise in a catch block so a rejection (e.g. offline) doesn't reject the race
        const safePrefetch = (cached as Promise<string>).catch(() => new Promise<string>(() => {})); // Never resolve on error so prioritizedFetch wins

        resolvedDesc = await Promise.race([
          safePrefetch,
          prioritizedFetch
        ]);
      } else {
        console.log(`[Details Priority Engine] No active prefetch for ${productTitle}. Launching prioritized 0ms fetch...`);
        resolvedDesc = await prioritizedFetch;
      }
    } catch (err) {
      console.log("[Details Priority Engine] Prioritized fetch PocketBase offline fallback.", err);
      // Fallback to local hardcoded catalog
      if (product) {
        const fallback = fallbackProducts.find(p => p.id === product.id);
        resolvedDesc = fallback?.description || "";
      }
    }

    if (!product) return;
    description = resolvedDesc;
    cachedDescriptions[product.id] = resolvedDesc; // Save in cache as resolved string
    isDescriptionLoading = false;
    
    // Record byte size for telemetry
    const textBytes = new Blob([resolvedDesc]).size;
    onDownloadProgress(textBytes, `Resolved Description (${product.title})`);

    const endTime = performance.now();
    onRecordTelemetry({ delay: endTime - startTime, reqCountDelta: -1 });
  }

  async function loadHighResImage() {
    if (!product) return;

    // Load high resolution image in the background with simulated network delay
    highResLoading = true;
    
    if (imageDelay > 0) {
      isSimulatingLatency = true;
      // Wait for the simulated image download latency
      await new Promise(resolve => setTimeout(resolve, imageDelay));
      isSimulatingLatency = false;
    }
    
    if (!product) return;
    const productId = product.id;
    const productTitle = product.title;

    let resolvedHighResUrl = "";
    const fallback = fallbackProducts.find(p => p.id === productId);

    if (selectedColor && product.variantImages && product.variantImages[selectedColor]) {
      resolvedHighResUrl = product.variantImages[selectedColor].highRes;
    } else if (selectedColor && fallback?.variantImages && fallback.variantImages[selectedColor]) {
      resolvedHighResUrl = fallback.variantImages[selectedColor].highRes;
    } else {
      try {
        const pb = new PocketBase(pocketbaseUrl);
        const record = await pb.collection("products").getOne(productId);
        resolvedHighResUrl = record.highResImage ? pb.files.getUrl(record, record.highResImage) : "";
      } catch (err) {
        resolvedHighResUrl = fallback?.highResImage || "";
      }
    }

    if (!resolvedHighResUrl) {
      highResLoading = false;
      return;
    }

    try {
      if (product) onRecordTelemetry({ reqCountDelta: 1 });
      let lastLoaded = 0;
      const response = await fetchWithProgress(resolvedHighResUrl, (loaded, total) => {
        if (!product) return;
        
        const delta = loaded - lastLoaded;
        lastLoaded = loaded;
        
        highResLoadedBytes = loaded;
        highResTotalBytes = total;
        
        if (total > 0) {
          highResProgress = Math.round((loaded / total) * 100);
        } else {
          // Fallback if Content-Length is missing (assume 120 KB average)
          highResProgress = Math.min(Math.round((loaded / 120000) * 100), 99);
        }

        onDownloadProgress(delta, `1600p Image (${productTitle})`);
      });
      
      if (!product) return;
      const blob = await response.blob();
      
      if (!product) return;
      highResSrc = URL.createObjectURL(blob);
      highResLoaded = true;
      highResLoading = false;
      displayHighRes = true;
    } catch (err) {
      console.warn("Failed high-res download, falling back to raw image URL", err);
      if (product) {
        highResSrc = resolvedHighResUrl;
        highResLoaded = true;
        highResLoading = false;
        displayHighRes = true;
      }
    } finally {
      if (product) {
        onRecordTelemetry({ reqCountDelta: -1 });
      }
    }
  }

  async function loadReviews() {
    if (!product) return;
    isReviewsLoading = true;
    expandedHistories = {};
    
    try {
      const pb = new PocketBase(pocketbaseUrl);
      
      const records = await pb.collection("reviews").getFullList({
        filter: `product='${product.id}'`,
        expand: "user",
        sort: "-created"
      });
      
      reviews = records.map(r => ({
        id: r.id,
        product: r.product,
        user: r.user,
        rating: r.rating,
        comment: r.comment,
        images: r.images ? r.images.map((img: string) => pb.files.getUrl(r, img)) : [],
        history: r.history || [],
        created: r.created,
        updated: r.updated,
        expand: r.expand ? {
          user: {
            name: r.expand.user?.name,
            username: r.expand.user?.username,
            avatar: r.expand.user?.avatar ? pb.files.getUrl(r.expand.user, r.expand.user.avatar) : undefined
          }
        } : undefined
      }));
    } catch (err) {
      console.warn("[Reviews Engine] PocketBase offline. Falling back to local mock reviews.", err);
      reviews = getFallbackReviews(product.id);
    } finally {
      isReviewsLoading = false;
    }
  }

  function handleFileChange(e: Event) {
    const input = e.target as HTMLInputElement;
    if (!input.files) return;
    
    const files = Array.from(input.files);
    
    if (reviewFiles.length + files.length > 5) {
      reviewError = "Maximum 5 review photos allowed";
      return;
    }
    
    for (const file of files) {
      reviewFiles = [...reviewFiles, file];
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          reviewPreviews = [...reviewPreviews, event.target.result as string];
        }
      };
      reader.readAsDataURL(file);
    }
  }

  function removeFile(index: number) {
    reviewFiles = reviewFiles.filter((_, i) => i !== index);
    reviewPreviews = reviewPreviews.filter((_, i) => i !== index);
  }

  async function submitReview(e: Event) {
    e.preventDefault();
    if (!currentUser || !product) return;
    
    reviewError = null;
    isReviewSubmitting = true;
    
    const pb = new PocketBase(pocketbaseUrl);
    
    try {
      const formData = new FormData();
      formData.append("product", product.id);
      formData.append("user", currentUser.id);
      formData.append("rating", String(reviewRating));
      formData.append("comment", reviewComment);
      
      // If editing, compile previous version details inside history JSON
      if (userExistingReview) {
        const historyEntry = {
          rating: userExistingReview.rating,
          comment: userExistingReview.comment,
          images: userExistingReview.images || [],
          updatedAt: new Date().toISOString()
        };
        
        const updatedHistory = [
          ...(userExistingReview.history || []),
          historyEntry
        ];
        
        formData.append("history", JSON.stringify(updatedHistory));
      } else {
        formData.append("history", JSON.stringify([]));
      }
      
      // Append files
      for (const file of reviewFiles) {
        formData.append("images", file);
      }
      
      if (userExistingReview) {
        await pb.collection("reviews").update(userExistingReview.id, formData);
        console.log("[Reviews Engine] Review updated successfully.");
      } else {
        await pb.collection("reviews").create(formData);
        console.log("[Reviews Engine] Review created successfully.");
      }
      
      await loadReviews();

      // Recalculate average rating
      const newAverageRating = reviews.length > 0
        ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1))
        : 4.5;
      
      // Update product rating in PocketBase
      try {
        await pb.collection("products").update(product.id, {
          rating: newAverageRating
        });
        console.log("[Reviews Engine] Product average rating updated in PocketBase to:", newAverageRating);
      } catch (err) {
        console.warn("[Reviews Engine] Failed to update product average rating in PocketBase:", err);
      }

      // Update local reactive product rating
      if (product) {
        product.rating = newAverageRating;
      }

      isReviewFormOpen = false;
      resetReviewForm();
    } catch (err: any) {
      console.error("[Reviews Engine] Submission failed", err);
      reviewError = err.message || "Failed to submit review.";
      
      // In-memory fallback if PocketBase is offline (mock mode)
      const dateStr = new Date().toISOString();
      if (userExistingReview) {
        const historyEntry = {
          rating: userExistingReview.rating,
          comment: userExistingReview.comment,
          images: userExistingReview.images || [],
          updatedAt: dateStr
        };
        
        reviews = reviews.map(r => {
          if (r.user === currentUser.id) {
            return {
              ...r,
              rating: reviewRating,
              comment: reviewComment,
              history: [...(r.history || []), historyEntry],
              updated: dateStr
            };
          }
          return r;
        });
      } else {
        reviews = [
          {
            id: `mock-rev-${Date.now()}`,
            product: product.id,
            user: currentUser.id,
            expand: {
              user: {
                name: currentUser.name || "Test User",
                username: currentUser.username
              }
            },
            rating: reviewRating,
            comment: reviewComment,
            images: reviewPreviews,
            history: [],
            created: dateStr,
            updated: dateStr
          },
          ...reviews
        ];
      }

      // Recalculate average rating for offline mock reviews
      const newAverageRating = reviews.length > 0
        ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1))
        : 4.5;
      if (product) {
        product.rating = newAverageRating;
      }
      
      isReviewFormOpen = false;
      resetReviewForm();
    } finally {
      isReviewSubmitting = false;
    }
  }

  function resetReviewForm() {
    reviewRating = 5;
    reviewComment = "";
    reviewFiles = [];
    reviewPreviews = [];
    reviewError = null;
    isReviewSubmitting = false;
  }

  function openEditForm() {
    if (!userExistingReview) return;
    reviewRating = userExistingReview.rating;
    reviewComment = userExistingReview.comment;
    reviewPreviews = userExistingReview.images || [];
    reviewFiles = [];
    isReviewFormOpen = true;
  }
</script>

<div class="details-container fade-in">
  <!-- Top Navigation Bar -->
  <div class="nav-bar">
    <button class="back-btn glass" onclick={onBack}>
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-chevron-left"><polyline points="15 18 9 12 15 6"></polyline></svg>
      <span>Back to Gallery</span>
    </button>
    <div class="speed-telemetry-tag glass">
      <span class="speed-pulse"></span>
      <span>Progressive Performance Mode</span>
    </div>
  </div>

  <div class="details-grid">
    <!-- Image Showcase -->
    <div class="image-showcase glass">
      <div 
        class="image-viewport" 
        onclick={() => { if (highResLoaded || !highResLoading) isLightboxOpen = true; }} 
        role="button" 
        tabindex="0" 
        onkeydown={(e) => e.key === "Enter" && (isLightboxOpen = true)}
        style="cursor: zoom-in;"
        title="Click to enlarge image"
      >
        <!-- Base 360p Image: Loaded Instantly from cache -->
        <img 
          src={activeLowResSrc} 
          alt={product.title} 
          class="display-img base-blur {displayHighRes ? 'faded' : ''}" 
          decoding="async"
        />
        
        <!-- High-res Image: Loaded Progressively in background and crossfades -->
        {#if displayHighRes && highResSrc}
          <img 
            src={highResSrc} 
            alt={product.title} 
            class="display-img upgraded-res fade-in" 
            decoding="async"
          />
        {/if}

        <!-- Stream-based Elegant Bottom Visual Progress Overlay like fetch-basic -->
        {#if highResLoading}
          <div class="high-res-bottom-progress fade-in">
            <div class="progress-bar-strip">
              <div class="progress-bar-fill" style="width: {highResProgress}%;"></div>
            </div>
            <div class="progress-info-row">
              <div class="progress-info-left">
                <span class="pulse-dot {isSimulatingLatency ? 'throttled' : 'active'}"></span>
                <span class="progress-status-text">
                  {#if isSimulatingLatency}
                    Simulating latency throttle (+{imageDelay}ms)...
                  {:else}
                    Downloading 1600p ultra... <strong>{highResProgress}%</strong>
                  {/if}
                </span>
              </div>
              <div class="progress-info-right">
                {#if !isSimulatingLatency}
                  <span class="progress-bytes-label">
                    {formatBytes(highResLoadedBytes)}
                    {#if highResTotalBytes > 0}
                      / {formatBytes(highResTotalBytes)}
                    {/if}
                  </span>
                {:else}
                  <span class="progress-bytes-label">queued</span>
                {/if}
              </div>
            </div>
          </div>
        {/if}

        <!-- Status Overlays -->
        <div class="image-status-bar">
          {#if highResLoaded}
            <span class="badge status-high">1600p Ultra Active</span>
          {:else if !highResLoading}
            <span class="badge status-low">360p WebP Cached</span>
          {/if}
        </div>
      </div>
    </div>

    <!-- Product Text Showcase -->
    <div class="info-showcase glass">
      <span class="category-pill">{product.category}</span>
      
      <!-- TITLE IS SHOWN INSTANTLY FROM PREVIOUS CARD STATE -->
      <h1 class="details-title">{product.title}</h1>
      
      <div class="stats-row">
        <div class="price-box">
          <span class="label">PRICE</span>
          <span class="value">${product.price.toFixed(2)}</span>
        </div>
        <div class="rating-box">
          <span class="label">RATING</span>
          <span class="value">★ {displayRating}</span>
        </div>
        <div class="badge bandwidth-saved-indicator">
          <span>Bandwidth Saved:</span>
          <strong>{!displayHighRes ? "258 KB (92%)" : "0 KB"}</strong>
        </div>
      </div>

      <div class="divider"></div>

      <!-- Description Block with skeleton loading fallback -->
      <div class="description-section">
        <h3 class="section-title">Product Details</h3>
        {#if isDescriptionLoading}
          <!-- SKELETON Fallback under slow network simulation -->
          <div class="skeleton-wrapper fade-in">
            <span class="skeleton skeleton-text skeleton-long"></span>
            <span class="skeleton skeleton-text skeleton-med"></span>
            <span class="skeleton skeleton-text skeleton-long"></span>
            <span class="skeleton skeleton-text skeleton-short"></span>
            <div class="skeleton-badge">
              <span class="loader-dot"></span>
              <span>Fetching description... ({descriptionDelay}ms delay profile)</span>
            </div>
          </div>
        {:else}
          <!-- Smooth fade-in of the fetched details description -->
          <p class="product-description fade-in">
            {description}
          </p>
          <div class="prefetch-hit-tag fade-in">
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="feather feather-check"><polyline points="20 6 9 17 4 12"></polyline></svg>
            <span>Cached description loaded in 0ms</span>
          </div>
        {/if}
      </div>

      {#if (product.colors && product.colors.length > 0) || (product.sizes && product.sizes.length > 0)}
        <div class="options-container">
          {#if product.colors && product.colors.length > 0}
            <div class="options-group">
              <span class="options-label">COLOR: {selectedColor}</span>
              <div class="options-selector colors-grid">
                {#each product.colors as color (color)}
                  <button 
                    class="option-chip color-chip"
                    class:selected={selectedColor === color}
                    onclick={() => selectedColor = color}
                    aria-label="Select Color {color}"
                  >
                    <span 
                      class="color-indicator" 
                      style:background-color={getColorHex(color)}
                      style:border={getColorHex(color) === '#ffffff' ? '1px solid rgba(255,255,255,0.3)' : 'none'}
                    ></span>
                  </button>
                {/each}
              </div>
            </div>
          {/if}

          {#if product.sizes && product.sizes.length > 0}
            <div class="options-group">
              <span class="options-label">SIZE / CAPACITY: {selectedSize}</span>
              <div class="options-selector sizes-grid">
                {#each product.sizes as size (size)}
                  <button 
                    class="option-chip size-chip"
                    class:selected={selectedSize === size}
                    onclick={() => selectedSize = size}
                  >
                    {size}
                  </button>
                {/each}
              </div>
            </div>
          {/if}
        </div>
      {/if}

      <div class="action-section">
        <button 
          class="glow-btn cart-btn"
          onclick={() => cart.add(product, 1, selectedColor || undefined, selectedSize || undefined)}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-shopping-bag"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line><path d="M16 10a4 4 0 0 1-8 0"></path></svg>
          <span>Reserve Product</span>
        </button>
      </div>
    </div>
  </div>

  <!-- Technical Specifications Sheet -->
  <div class="details-section-wrapper specifications-block glass fade-in">
    <h3 class="section-title-large">TECHNICAL SPECIFICATIONS</h3>
    <p class="section-subtitle-muted">CHRONO-MINIMAL ENGINEERING SPECS SHEET</p>
    
    <div class="specs-grid">
      {#each Object.entries(product.specifications || {}) as [key, value] (key)}
        <div class="specs-row-item">
          <span class="specs-key">{key}</span>
          <span class="specs-value">{value}</span>
        </div>
      {/each}
    </div>
  </div>

  <!-- Customer Reviews Showcase Tab -->
  <div class="details-section-wrapper reviews-block glass fade-in">
    <div class="reviews-header-row">
      <div>
        <h3 class="section-title-large">CUSTOMER REVIEWS</h3>
        <p class="section-subtitle-muted">VERIFIED AUDIT LOGS ({reviews.length} total)</p>
      </div>
      
      <!-- Submission Control -->
      {#if currentUser}
        {#if userExistingReview}
          <button class="review-action-btn glow-btn" onclick={openEditForm}>
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-edit"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
            <span>Edit My Review</span>
          </button>
        {:else}
          <button class="review-action-btn glow-btn" onclick={() => { resetReviewForm(); isReviewFormOpen = true; }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-edit-3"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
            <span>Write a Review</span>
          </button>
        {/if}
      {:else}
        <button class="review-action-btn glass" onclick={() => {
          const event = new CustomEvent("trigger-signin", { bubbles: true });
          document.dispatchEvent(event);
        }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-lock"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
          <span>Sign In to Review</span>
        </button>
      {/if}
    </div>

    <!-- Live Review Submission Card -->
    {#if isReviewFormOpen}
      <div class="review-form-card glass fade-in">
        <div class="form-header">
          <h4>{userExistingReview ? "REVISE MY PRODUCT AUDIT" : "NEW PRODUCT AUDIT REPORT"}</h4>
          <button class="form-close-btn" onclick={() => { isReviewFormOpen = false; resetReviewForm(); }}>×</button>
        </div>
        
        {#if reviewError}
          <div class="form-error">{reviewError}</div>
        {/if}

        <form onsubmit={submitReview}>
          <div class="form-input-group">
            <span class="form-label">RATING STAGES</span>
            <div class="star-rating-select">
              {#each Array(5) as _, idx (idx)}
                <button 
                  type="button" 
                  class="star-select-btn {idx < reviewRating ? 'active' : ''}"
                  onclick={() => (reviewRating = idx + 1)}
                >
                  ★
                </button>
              {/each}
            </div>
          </div>

          <div class="form-input-group">
            <label for="review-comment" class="form-label">COMMENTARY LOG</label>
            <textarea 
              id="review-comment" 
              bind:value={reviewComment} 
              placeholder="Provide a technical evaluation of the design, build, and user experience..." 
              required
            ></textarea>
          </div>

          <div class="form-input-group">
            <span class="form-label">VISUAL PROOF ATTACHMENTS (MAX 5)</span>
            <div class="file-uploader-box">
              <label for="review-photos" class="file-upload-trigger glass">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-camera"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>
                <span>Upload Photos</span>
              </label>
              <input 
                type="file" 
                id="review-photos" 
                multiple 
                accept="image/*" 
                onchange={handleFileChange}
                style="display: none;"
              />
            </div>
            
            {#if reviewPreviews.length > 0}
              <div class="form-previews-grid">
                {#each reviewPreviews as src, idx (src)}
                  <div class="form-preview-thumb">
                    <img {src} alt="Review preview" decoding="async" />
                    <button type="button" class="remove-thumb-btn" onclick={() => removeFile(idx)}>×</button>
                  </div>
                {/each}
              </div>
            {/if}
          </div>

          <div class="form-actions">
            <button type="submit" class="glow-btn form-submit-btn" disabled={isReviewSubmitting}>
              {#if isReviewSubmitting}
                <span>TRANSMITTING REPORT...</span>
              {:else}
                <span>TRANSMIT PRODUCT AUDIT</span>
              {/if}
            </button>
          </div>
        </form>
      </div>
    {/if}

    <!-- REVIEWS ANALYTICS TELEMETRY PANEL -->
    {#if !isReviewsLoading && reviews.length > 0}
      <div class="reviews-analytics-panel glass fade-in">
        <!-- Left: Rating Breakdown & Filter -->
        <div class="rating-breakdown-col">
          <span class="telemetry-panel-label">RATING DISTRIBUTION</span>
          <div class="rating-bars-list">
            {#each [5, 4, 3, 2, 1] as stars (stars)}
              {@const count = reviews.filter(r => r.rating === stars).length}
              {@const pct = reviews.length > 0 ? (count / reviews.length) * 100 : 0}
              <button 
                type="button"
                class="rating-bar-row" 
                class:active={reviewFilter === stars}
                onclick={() => reviewFilter = reviewFilter === stars ? null : stars}
                title="Filter by {stars} stars"
              >
                <span class="stars-label">{stars} ★</span>
                <div class="bar-track">
                  <div class="bar-fill" style="width: {pct}%"></div>
                </div>
                <span class="count-label">{count}</span>
              </button>
            {/each}
          </div>
          {#if reviewFilter !== null}
            <button type="button" class="clear-filter-btn" onclick={() => reviewFilter = null}>
              ✕ Reset rating filter
            </button>
          {/if}
        </div>

        <!-- Right: Sentiment Telemetry Dials -->
        <div class="sentiment-analysis-col border-left">
          <span class="telemetry-panel-label">SENTIMENT ANALYTICS</span>
          
          <div class="sentiment-status-box">
            <div class="sentiment-score-circle">
              <span class="score-num">{sentimentAnalytics.score}%</span>
              <span class="score-lbl">POSITIVE BIAS</span>
            </div>
            
            <div class="sentiment-details">
              <div class="sentiment-badge {sentimentAnalytics.grade.toLowerCase()}">
                <span class="pulse-dot"></span>
                <span>GRADE: {sentimentAnalytics.grade}</span>
              </div>
              <p class="sentiment-text-summary">
                System matched <strong class="value-highlight">{sentimentAnalytics.posCount}</strong> positive and <strong class="value-highlight">{sentimentAnalytics.negCount}</strong> critical semantic keywords from client audits.
              </p>
            </div>
          </div>
        </div>
      </div>
    {/if}

    <!-- Reviews List -->
    {#if isReviewsLoading}
      <div class="reviews-loading-wrapper">
        <span class="reviews-spinner"></span>
        <span>Scanning audit log database...</span>
      </div>
    {:else if reviews.length === 0}
      <div class="reviews-empty-state">
        <p>No customer reviews logged yet. Be the first to audit this product.</p>
      </div>
    {:else if filteredReviews.length === 0}
      <div class="reviews-empty-state">
        <p>No customer reviews logged with {reviewFilter} stars. Try resetting the filters.</p>
        <button type="button" class="clear-filter-btn border glass" onclick={() => reviewFilter = null}>Reset Gutter Filters</button>
      </div>
    {:else}
      <div class="reviews-list">
        {#each reviews as rev (rev.id)}
          <div class="review-card glass fade-in">
            <div class="review-card-header">
              <div class="reviewer-meta">
                <div class="reviewer-avatar">
                  {rev.expand?.user?.name ? rev.expand.user.name.split(" ").map(n => n[0]).join("").slice(0, 2) : rev.expand?.user?.username?.slice(0, 2) || "GR"}
                </div>
                <div>
                  <span class="reviewer-name">{rev.expand?.user?.name || rev.expand?.user?.username || "Guest Reviewer"}</span>
                  <span class="review-date">
                    {new Date(rev.created).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                  </span>
                </div>
              </div>
              
              <div style="display: flex; align-items: center; gap: 8px;">
                <div class="review-card-stars">
                  {#each Array(5) as _, starIdx (starIdx)}
                    <span class="star-char {starIdx < rev.rating ? 'active' : ''}">★</span>
                  {/each}
                </div>
                
                {#if rev.history && rev.history.length > 0}
                  <button 
                    class="edited-badge" 
                    onclick={() => expandedHistories[rev.id] = !expandedHistories[rev.id]}
                  >
                    Edited
                    <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-chevron-down {expandedHistories[rev.id] ? 'rotate' : ''}"><polyline points="6 9 12 15 18 9"></polyline></svg>
                  </button>
                {/if}
              </div>
            </div>

            {#if expandedHistories[rev.id] && rev.history && rev.history.length > 0}
              <div class="review-audit-history-panel fade-in">
                <div class="history-title">VERSION AUDIT TRAIL LOG</div>
                {#each [...rev.history].reverse() as hist, hIdx (hist.updatedAt || hIdx)}
                  <div class="history-row">
                    <div class="history-meta">
                      <span class="history-version">Version {rev.history.length - hIdx} Archive</span>
                      <span class="history-date">
                        {new Date(hist.updatedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div class="history-stars">
                      {#each Array(5) as _, starIdx (starIdx)}
                        <span class="star-char {starIdx < hist.rating ? 'active' : ''}">★</span>
                      {/each}
                    </div>
                    <p class="history-comment">"{hist.comment}"</p>
                  </div>
                {/each}
              </div>
            {/if}

            <p class="review-comment-text">"{rev.comment}"</p>

            {#if rev.images && rev.images.length > 0}
              <div class="review-images-showcase">
                {#each rev.images as src (src)}
                  <div 
                    class="review-thumb-item" 
                    onclick={() => { highResSrc = src; displayHighRes = true; highResLoaded = true; isLightboxOpen = true; }}
                    role="button"
                    tabindex="0"
                    onkeydown={(e) => e.key === 'Enter' && (highResSrc = src)}
                  >
                    <img {src} alt="Review attachment proof" decoding="async" />
                  </div>
                {/each}
              </div>
            {/if}
          </div>
        {/each}
      </div>
    {/if}
  </div>

  <!-- Dynamic Category-Prioritized Suggested Products -->
  <div class="details-section-wrapper suggestions-block glass fade-in">
    <h3 class="section-title-large">SUGGESTED FOR YOU</h3>
    <p class="section-subtitle-muted">DYNAMICALLY TAILORED WORKSTATION CONFIGS</p>
    
    <div class="suggestions-grid">
      {#each suggestedProducts as suggProduct (suggProduct.id)}
        <div class="sugg-card-wrapper">
          <ProductCard
            product={suggProduct}
            isPrefetched={false}
            onHoverPrefetch={() => {}}
            onSelect={(selected) => {
              product = selected;
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </div>
      {/each}
    </div>
  </div>
</div>

<style>
  .details-container {
    display: flex;
    flex-direction: column;
    gap: 20px;
    margin-top: 10px;
  }

  .nav-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .back-btn {
    display: flex;
    align-items: center;
    gap: 8px;
    background: rgba(128, 128, 128, 0.02);
    border: 1px solid var(--border-glass);
    color: var(--text-secondary);
    font-family: var(--font-heading);
    font-size: 0.85rem;
    font-weight: 600;
    padding: 10px 18px;
    cursor: pointer;
    border-radius: 8px;
    transition: var(--transition-fast);
  }

  .back-btn svg {
    width: 16px;
    height: 16px;
    transition: transform 0.2s ease;
  }

  .back-btn:hover {
    color: var(--text-primary);
    border-color: var(--border-glow);
    background: rgba(128, 128, 128, 0.05);
  }

  .back-btn:hover svg {
    transform: translateX(-3px);
  }

  .speed-telemetry-tag {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 18px;
    font-size: 0.72rem;
    font-weight: 700;
    color: var(--text-primary);
    letter-spacing: 0.05em;
    text-transform: uppercase;
    border: 1px solid var(--border-glass);
    border-radius: 8px;
  }

  .speed-pulse {
    width: 6px;
    height: 6px;
    background: var(--text-primary);
    border-radius: 50%;
    box-shadow: 0 0 8px var(--text-primary);
    animation: pulse 1.5s infinite;
  }

  @keyframes pulse {
    0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(255, 255, 255, 0.3); }
    70% { transform: scale(1); box-shadow: 0 0 0 6px rgba(255, 255, 255, 0); }
    100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(255, 255, 255, 0); }
  }

  .details-grid {
    display: grid;
    grid-template-columns: 5fr 6fr;
    gap: 24px;
  }

  @media (max-width: 900px) {
    .details-grid {
      grid-template-columns: 1fr;
    }
  }

  .image-showcase {
    position: relative;
    padding: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 400px;
    height: 100%;
    background: rgba(128, 128, 128, 0.02);
  }

  .image-viewport {
    position: relative;
    width: 100%;
    height: 380px;
    border-radius: 12px;
    overflow: hidden;
    background: rgba(0, 0, 0, 0.1);
  }

  .display-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    position: absolute;
    top: 0;
    left: 0;
    transition: opacity 0.8s ease-in-out;
  }

  .base-blur {
    filter: blur(0px);
  }

  .base-blur.faded {
    opacity: 0.15;
  }

  .upgraded-res {
    z-index: 3;
  }

  .image-status-bar {
    position: absolute;
    bottom: 16px;
    left: 16px;
    z-index: 10;
  }

  .image-status-bar .badge {
    font-size: 0.65rem;
    font-weight: 700;
    padding: 6px 12px;
    border-radius: 8px;
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
  }

  .status-high {
    background: rgba(128, 128, 128, 0.08);
    color: var(--text-primary);
    border: 1px solid var(--border-glass);
  }

  .status-low {
    background: var(--bg-card);
    color: var(--text-secondary);
    border: 1px solid var(--border-glass);
  }

  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }

  .info-showcase {
    padding: 32px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
  }

  .category-pill {
    font-size: 0.68rem;
    font-weight: 700;
    color: var(--text-primary);
    background: rgba(128, 128, 128, 0.05);
    padding: 4px 10px;
    border-radius: 6px;
    border: 1px solid var(--border-glass);
    text-transform: uppercase;
    letter-spacing: 0.08em;
    margin-bottom: 16px;
  }

  .details-title {
    font-size: 2.2rem;
    font-weight: 700;
    margin-bottom: 20px;
    line-height: 1.1;
  }

  .stats-row {
    display: flex;
    align-items: center;
    gap: 24px;
    margin-bottom: 24px;
    flex-wrap: wrap;
    width: 100%;
  }

  .price-box, .rating-box {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .label {
    font-size: 0.6rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: var(--text-muted);
  }

  .price-box .value {
    font-family: var(--font-heading);
    font-size: 1.8rem;
    font-weight: 700;
    color: var(--text-primary);
  }

  .rating-box .value {
    font-size: 1.25rem;
    font-weight: 600;
    color: var(--text-primary);
  }

  .bandwidth-saved-indicator {
    background: rgba(128, 128, 128, 0.05);
    color: var(--text-secondary);
    border: 1px solid var(--border-glass);
    font-size: 0.7rem;
    padding: 8px 12px;
    border-radius: 8px;
    margin-left: auto;
  }

  @media (max-width: 600px) {
    .bandwidth-saved-indicator {
      margin-left: 0;
      width: 100%;
      text-align: center;
    }
  }

  .divider {
    width: 100%;
    height: 1px;
    background: var(--border-glass);
    margin-bottom: 24px;
  }

  .description-section {
    width: 100%;
    margin-bottom: 32px;
    text-align: left;
  }

  .section-title {
    font-size: 0.95rem;
    font-weight: 700;
    letter-spacing: 0.02em;
    margin-bottom: 12px;
    color: var(--text-primary);
  }

  .product-description {
    font-size: 0.92rem;
    color: var(--text-secondary);
    line-height: 1.6;
  }

  .prefetch-hit-tag {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: rgba(128, 128, 128, 0.05);
    color: var(--text-secondary);
    border-radius: 6px;
    padding: 4px 8px;
    font-size: 0.65rem;
    font-weight: 600;
    margin-top: 12px;
  }

  /* Shimmer Skeleton Styles */
  .skeleton-wrapper {
    display: flex;
    flex-direction: column;
    gap: 10px;
    width: 100%;
  }

  .skeleton-text {
    height: 12px;
  }

  .skeleton-long {
    width: 100%;
  }

  .skeleton-med {
    width: 85%;
  }

  .skeleton-short {
    width: 50%;
  }

  .skeleton-badge {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.72rem;
    color: var(--text-muted);
    font-weight: 500;
    margin-top: 10px;
  }

  .loader-dot {
    width: 6px;
    height: 6px;
    background: var(--text-muted);
    border-radius: 50%;
    animation: flash 1s infinite alternate;
  }

  @keyframes flash {
    0% { opacity: 0.3; }
    100% { opacity: 1; }
  }

  .options-container {
    display: flex;
    flex-direction: column;
    gap: 20px;
    margin: 24px 0 28px 0;
    padding: 20px;
    background: rgba(255, 255, 255, 0.01);
    border: 1px solid var(--border-glass);
    border-radius: 8px;
    text-align: left;
  }

  .options-group {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .options-label {
    font-size: 0.65rem;
    font-weight: 700;
    color: var(--text-muted);
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .options-selector {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .option-chip {
    background: rgba(255, 255, 255, 0.02);
    border: 1px solid var(--border-glass);
    color: var(--text-secondary);
    padding: 8px 14px;
    font-size: 0.75rem;
    font-weight: 600;
    border-radius: 4px;
    cursor: pointer;
    transition: var(--transition-fast);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .option-chip:hover {
    color: #ffffff;
    border-color: #ffffff;
    background: rgba(255, 255, 255, 0.05);
  }

  .option-chip.selected {
    color: #000000;
    background: #ffffff;
    border-color: #ffffff;
    box-shadow: 0 0 10px rgba(255, 255, 255, 0.2);
  }

  /* Color indicators circular layout */
  .color-chip {
    padding: 0;
    border-radius: 50%;
    width: 32px;
    height: 32px;
    min-width: 32px;
    border-color: var(--border-glass);
    background: rgba(255, 255, 255, 0.02);
  }

  .color-chip:hover {
    border-color: rgba(255, 255, 255, 0.5);
  }

  .color-chip.selected {
    background: rgba(255, 255, 255, 0.1);
    border-color: #ffffff;
    border-width: 2px;
    box-shadow: 0 0 12px rgba(255, 255, 255, 0.25);
  }

  .color-indicator {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    display: inline-block;
  }

  .action-section {
    width: 100%;
  }

  .cart-btn {
    width: 100%;
    justify-content: center;
    padding: 16px;
    font-size: 1rem;
  }

  /* Fullscreen Lightbox Overlay */
  .lightbox-overlay {
    position: fixed;
    inset: 0;
    z-index: 10000;
    background: rgba(0, 0, 0, 0.95);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    cursor: zoom-out;
  }

  .lightbox-img {
    max-width: 95%;
    max-height: 90vh;
    object-fit: contain;
    border-radius: 12px;
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);
    border: 1px solid var(--border-glass);
    transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  }

  .lightbox-close-btn {
    position: absolute;
    top: 24px;
    right: 24px;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.1);
    color: #ffffff;
    width: 48px;
    height: 48px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: var(--transition-fast);
    z-index: 10001;
  }

  .lightbox-close-btn:hover {
    background: #ffffff;
    color: #000000;
    transform: rotate(90deg);
  }

  .lightbox-close-btn svg {
    width: 20px;
    height: 20px;
  }

  /* Scale in animation */
  .scale-in {
    animation: scaleIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
  }

  @keyframes scaleIn {
    from { transform: scale(0.95); opacity: 0; }
    to { transform: scale(1); opacity: 1; }
  }

  /* Elegant Stream-based Bottom Visual Progress Bar */
  .high-res-bottom-progress {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 10;
    background: rgba(10, 10, 10, 0.85);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    border-top: 1px solid rgba(255, 255, 255, 0.08);
    display: flex;
    flex-direction: column;
    animation: slideUpBottom 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }

  @keyframes slideUpBottom {
    from { transform: translateY(100%); }
    to { transform: translateY(0); }
  }

  .progress-bar-strip {
    width: 100%;
    height: 4px;
    background: rgba(255, 255, 255, 0.15);
    position: relative;
    overflow: hidden;
  }

  .progress-bar-fill {
    height: 100%;
    background: #ffffff;
    transition: width 0.15s cubic-bezier(0.1, 0.8, 0.25, 1);
    box-shadow: 0 0 10px rgba(255, 255, 255, 0.8);
  }

  .progress-info-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10px 16px;
    gap: 12px;
  }

  .progress-info-left {
    display: flex;
    align-items: center;
    gap: 8px;
    overflow: hidden;
  }

  .pulse-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #ffffff;
    box-shadow: 0 0 8px #ffffff;
  }

  .pulse-dot.active {
    background: #ffffff;
    box-shadow: 0 0 8px #ffffff;
    animation: pulseGlow 1.5s infinite;
  }

  .pulse-dot.throttled {
    background: #888888;
    box-shadow: 0 0 6px #888888;
    animation: flash 1s infinite alternate;
  }

  @keyframes pulseGlow {
    0% { opacity: 0.4; }
    50% { opacity: 1; }
    100% { opacity: 0.4; }
  }

  .progress-status-text {
    font-size: 0.72rem;
    font-weight: 600;
    color: #ffffff;
    letter-spacing: 0.02em;
    white-space: nowrap;
    text-overflow: ellipsis;
    overflow: hidden;
  }

  .progress-status-text strong {
    font-family: var(--font-heading);
    font-weight: 700;
  }

  .progress-info-right {
    flex-shrink: 0;
  }

  .progress-bytes-label {
    letter-spacing: -0.02em;
  }

  /* Structural Specifications, Reviews, and Suggestions Sections */
  .details-section-wrapper {
    margin-top: 32px;
    padding: 32px;
    text-align: left;
    display: flex;
    flex-direction: column;
    gap: 20px;
    background: rgba(128, 128, 128, 0.02);
  }

  .section-title-large {
    font-size: 1.1rem;
    font-weight: 700;
    color: #ffffff;
    letter-spacing: 0.08em;
    margin: 0;
  }

  .section-subtitle-muted {
    font-size: 0.58rem;
    font-weight: 700;
    color: var(--text-muted);
    letter-spacing: 0.15em;
    text-transform: uppercase;
    margin: 0 0 8px 0;
  }

  /* Specifications Grid */
  .specs-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 16px;
    width: 100%;
  }

  @media (max-width: 768px) {
    .specs-grid {
      grid-template-columns: 1fr;
    }
  }

  .specs-row-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid var(--border-glass);
    padding-bottom: 10px;
    transition: var(--transition-fast);
  }

  .specs-row-item:hover {
    border-color: rgba(255, 255, 255, 0.2);
  }

  .specs-key {
    font-size: 0.78rem;
    font-weight: 600;
    color: var(--text-secondary);
  }

  .specs-value {
    font-size: 0.78rem;
    font-weight: 600;
    color: #ffffff;
    font-family: var(--font-body);
  }

  /* Reviews Showcase */
  .reviews-header-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    gap: 16px;
  }

  .review-action-btn {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 18px;
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    cursor: pointer;
    border-radius: 8px;
    transition: var(--transition-fast);
  }

  .review-action-btn.glow-btn {
    border: none;
  }

  .review-action-btn.glass {
    background: rgba(128, 128, 128, 0.02);
    border: 1px solid var(--border-glass);
    color: var(--text-secondary);
  }

  .review-action-btn.glass:hover {
    background: rgba(128, 128, 128, 0.05);
    color: var(--text-primary);
    border-color: var(--border-glow);
  }

  /* Reviews Loading */
  .reviews-loading-wrapper {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    font-size: 0.8rem;
    color: var(--text-muted);
    padding: 40px 0;
  }

  .reviews-spinner {
    width: 14px;
    height: 14px;
    border: 2px solid var(--border-glass);
    border-top-color: var(--text-primary);
    border-radius: 50%;
    animation: spin 0.8s infinite linear;
  }

  .reviews-empty-state {
    text-align: center;
    padding: 40px 0;
    font-size: 0.82rem;
    color: var(--text-muted);
  }

  /* Review Submission Card Drawer */
  .review-form-card {
    background: rgba(10, 10, 10, 0.95) !important;
    border: 1px solid rgba(255, 255, 255, 0.08) !important;
    border-radius: 12px;
    padding: 24px;
    margin-top: 10px;
    display: flex;
    flex-direction: column;
    gap: 18px;
    box-shadow: 0 15px 40px rgba(0, 0, 0, 0.5);
  }

  .form-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
  }

  .form-header h4 {
    font-size: 0.78rem;
    font-weight: 700;
    color: #ffffff;
    letter-spacing: 0.05em;
    margin: 0;
  }

  .form-close-btn {
    background: transparent;
    border: none;
    color: var(--text-muted);
    font-size: 1.4rem;
    font-weight: 300;
    cursor: pointer;
    line-height: 1;
    padding: 0;
    transition: var(--transition-fast);
  }

  .form-close-btn:hover {
    color: #ffffff;
  }

  .form-error {
    background: rgba(255, 0, 0, 0.05);
    border: 1px solid rgba(255, 0, 0, 0.15);
    border-radius: 8px;
    padding: 10px;
    font-size: 0.72rem;
    color: #ff5555;
    text-align: left;
  }

  .form-input-group {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-bottom: 14px;
    text-align: left;
  }

  .form-label {
    font-size: 0.58rem;
    font-weight: 700;
    color: var(--text-muted);
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .star-rating-select {
    display: flex;
    gap: 6px;
  }

  .star-select-btn {
    background: transparent;
    border: none;
    color: rgba(255, 255, 255, 0.15);
    font-size: 1.6rem;
    cursor: pointer;
    padding: 0;
    transition: var(--transition-fast);
  }

  .star-select-btn.active, .star-select-btn:hover {
    color: #ffffff;
    text-shadow: 0 0 10px rgba(255, 255, 255, 0.4);
  }

  .review-form-card textarea {
    background: rgba(128, 128, 128, 0.02);
    border: 1px solid var(--border-glass);
    color: #ffffff;
    padding: 12px;
    font-size: 0.82rem;
    border-radius: 8px;
    outline: none;
    transition: var(--transition-fast);
    font-family: var(--font-body);
    min-height: 80px;
    resize: vertical;
  }

  .review-form-card textarea:focus {
    border-color: #ffffff;
    background: rgba(255, 255, 255, 0.02);
  }

  .file-uploader-box {
    display: flex;
    align-items: center;
  }

  .file-upload-trigger {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 18px;
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    cursor: pointer;
    background: rgba(128, 128, 128, 0.02);
    border: 1px solid var(--border-glass);
    color: var(--text-secondary);
    border-radius: 8px;
    transition: var(--transition-fast);
  }

  .file-upload-trigger:hover {
    background: rgba(128, 128, 128, 0.05);
    color: var(--text-primary);
    border-color: #ffffff;
  }

  .form-previews-grid {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 10px;
    margin-top: 10px;
  }

  .form-preview-thumb {
    position: relative;
    aspect-ratio: 1;
    border-radius: 6px;
    overflow: hidden;
    border: 1px solid var(--border-glass);
  }

  .form-preview-thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .remove-thumb-btn {
    position: absolute;
    top: 4px;
    right: 4px;
    background: rgba(0, 0, 0, 0.8);
    border: none;
    color: #ffffff;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    font-size: 0.65rem;
    padding: 0;
    line-height: 1;
  }

  .remove-thumb-btn:hover {
    background: #ff3333;
  }

  .form-submit-btn {
    width: 100%;
    padding: 14px;
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    justify-content: center;
  }

  /* Reviews List Card */
  .reviews-list {
    display: flex;
    flex-direction: column;
    gap: 16px;
    width: 100%;
  }

  .review-card {
    padding: 24px;
    background: rgba(128, 128, 128, 0.01);
    border: 1px solid var(--border-glass);
    border-radius: 12px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    text-align: left;
  }

  .review-card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    flex-wrap: wrap;
    gap: 10px;
  }

  .reviewer-meta {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .reviewer-avatar {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid var(--border-glass);
    color: var(--text-primary);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.65rem;
    font-weight: 700;
    text-transform: uppercase;
  }

  .reviewer-name {
    display: block;
    font-size: 0.82rem;
    font-weight: 700;
    color: #ffffff;
  }

  .review-date {
    display: block;
    font-size: 0.68rem;
    color: var(--text-muted);
    margin-top: 2px;
  }

  .review-card-stars {
    display: flex;
    gap: 2px;
  }

  .star-char {
    color: rgba(255, 255, 255, 0.15);
    font-size: 1rem;
  }

  .star-char.active {
    color: #ffffff;
    text-shadow: 0 0 6px rgba(255, 255, 255, 0.4);
  }

  .review-comment-text {
    font-size: 0.88rem;
    color: var(--text-secondary);
    line-height: 1.6;
    margin: 0;
    font-style: italic;
  }

  .review-images-showcase {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 4px;
  }

  .review-thumb-item {
    width: 64px;
    height: 64px;
    border-radius: 6px;
    overflow: hidden;
    border: 1px solid var(--border-glass);
    cursor: zoom-in;
    transition: var(--transition-fast);
  }

  .review-thumb-item:hover {
    border-color: #ffffff;
    transform: scale(1.05);
  }

  .review-thumb-item img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  /* Edit Version Audit History Panel */
  .edited-badge {
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid var(--border-glass);
    color: var(--text-secondary);
    font-size: 0.58rem;
    font-weight: 700;
    padding: 3px 8px;
    border-radius: 4px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 4px;
    transition: var(--transition-fast);
  }

  .edited-badge:hover {
    background: rgba(255, 255, 255, 0.08);
    color: #ffffff;
  }

  .edited-badge svg {
    transition: transform 0.2s ease;
  }

  .edited-badge svg.rotate {
    transform: rotate(180deg);
  }

  .review-audit-history-panel {
    background: rgba(0, 0, 0, 0.3);
    border: 1px solid var(--border-glass);
    border-radius: 8px;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin: 4px 0;
  }

  .history-title {
    font-size: 0.58rem;
    font-weight: 700;
    color: var(--text-muted);
    letter-spacing: 0.1em;
  }

  .history-row {
    border-left: 2px solid rgba(255, 255, 255, 0.08);
    padding-left: 12px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }

  .history-row:not(:last-child) {
    padding-bottom: 12px;
    border-bottom: 1px dashed rgba(255, 255, 255, 0.05);
  }

  .history-meta {
    display: flex;
    justify-content: space-between;
    width: 100%;
    align-items: center;
    font-size: 0.68rem;
  }

  .history-version {
    font-weight: 700;
    color: #ffffff;
  }

  .history-date {
    color: var(--text-muted);
  }

  .history-stars {
    display: flex;
    gap: 2px;
  }

  .history-comment {
    font-size: 0.78rem;
    color: var(--text-muted);
    margin: 4px 0 0 0;
    font-style: italic;
    text-align: left;
  }

  /* Suggested Products Grid */
  .suggestions-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 16px;
    width: 100%;
  }

  @media (max-width: 900px) {
    .suggestions-grid {
      grid-template-columns: repeat(2, 1fr);
    }
  }

  @media (max-width: 500px) {
    .suggestions-grid {
      grid-template-columns: 1fr;
    }
  }

  .sugg-card-wrapper {
    width: 100%;
  }

  /* Phone Mobile Viewport Optimizations */
  @media (max-width: 600px) {
    .image-viewport {
      height: 260px !important;
    }
    .details-title {
      font-size: 1.6rem !important;
      margin-bottom: 12px !important;
    }
    .info-showcase {
      padding: 20px !important;
    }
    .stats-row {
      gap: 16px !important;
    }
    .price-box .value {
      font-size: 1.5rem !important;
    }
    .lightbox-close-btn {
      top: 16px;
      right: 16px;
      width: 44px;
      height: 44px;
    }
  }

  /* Reviews Analytics Telemetry Panel Styles */
  .reviews-analytics-panel {
    background: rgba(20, 20, 20, 0.3) !important;
    border: 1px solid rgba(255, 255, 255, 0.04) !important;
    border-radius: 12px;
    padding: 24px;
    margin: 24px 0 32px 0;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 32px;
    box-sizing: border-box;
  }

  .telemetry-panel-label {
    font-size: 0.62rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    color: var(--text-muted);
    display: block;
    margin-bottom: 16px;
    text-transform: uppercase;
  }

  .rating-breakdown-col {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .rating-bars-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .rating-bar-row {
    background: transparent;
    border: none;
    padding: 0;
    margin: 0;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    text-align: left;
    transition: var(--transition-fast);
  }

  .rating-bar-row .stars-label {
    font-size: 0.72rem;
    font-weight: 600;
    color: var(--text-secondary);
    width: 32px;
    flex-shrink: 0;
  }

  .rating-bar-row .count-label {
    font-size: 0.72rem;
    font-family: monospace;
    font-weight: 700;
    color: var(--text-muted);
    width: 24px;
    text-align: right;
    flex-shrink: 0;
  }

  .bar-track {
    flex-grow: 1;
    height: 4px;
    background: rgba(255, 255, 255, 0.03);
    border-radius: 2px;
    overflow: hidden;
  }

  .bar-fill {
    height: 100%;
    background: var(--text-muted);
    border-radius: 2px;
    transition: background-color 0.3s ease, width 0.5s ease;
  }

  .rating-bar-row:hover .bar-fill {
    background: var(--text-secondary);
  }

  .rating-bar-row.active .stars-label {
    color: #ffffff;
  }

  .rating-bar-row.active .bar-fill {
    background: #ffffff;
    box-shadow: 0 0 6px rgba(255, 255, 255, 0.4);
  }

  .rating-bar-row.active .count-label {
    color: #ffffff;
  }

  .clear-filter-btn {
    align-self: flex-start;
    margin-top: 12px;
    background: transparent;
    border: 1px solid var(--border-glass);
    border-radius: 4px;
    color: var(--text-secondary);
    font-size: 0.65rem;
    font-weight: 700;
    padding: 4px 8px;
    cursor: pointer;
    transition: var(--transition-fast);
  }

  .clear-filter-btn:hover {
    color: #ffffff;
    border-color: #ffffff;
    background: rgba(255, 255, 255, 0.03);
  }

  .sentiment-analysis-col {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .sentiment-analysis-col.border-left {
    border-left: 1px solid rgba(255, 255, 255, 0.05);
    padding-left: 32px;
  }

  .sentiment-status-box {
    display: flex;
    align-items: center;
    gap: 24px;
  }

  .sentiment-score-circle {
    width: 80px;
    height: 80px;
    border-radius: 50%;
    border: 2px solid var(--border-glass);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background: rgba(255, 255, 255, 0.01);
    flex-shrink: 0;
  }

  .sentiment-score-circle .score-num {
    font-size: 1.25rem;
    font-family: monospace;
    font-weight: 700;
    color: #ffffff;
  }

  .sentiment-score-circle .score-lbl {
    font-size: 0.45rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    color: var(--text-muted);
    text-align: center;
    margin-top: 2px;
  }

  .sentiment-details {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .sentiment-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 0.58rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    padding: 3px 8px;
    border-radius: 4px;
    width: fit-content;
    text-transform: uppercase;
  }

  .sentiment-badge.positive {
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.3);
    color: #ffffff;
  }

  .sentiment-badge.positive .pulse-dot {
    background: #ffffff;
    box-shadow: 0 0 6px #ffffff;
  }

  .sentiment-badge.neutral {
    background: rgba(128, 128, 128, 0.05);
    border: 1px solid var(--border-glass);
    color: var(--text-secondary);
  }

  .sentiment-badge.neutral .pulse-dot {
    background: var(--text-secondary);
  }

  .sentiment-badge.critical {
    background: rgba(255, 255, 255, 0.02);
    border: 1px solid rgba(255, 255, 255, 0.1);
    color: var(--text-muted);
  }

  .sentiment-badge.critical .pulse-dot {
    background: var(--text-muted);
  }

  .pulse-dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    display: inline-block;
  }

  .sentiment-text-summary {
    font-size: 0.72rem;
    line-height: 1.5;
    color: var(--text-secondary);
    margin: 0;
  }

  /* Responsive styling for analytics panel */
  @media (max-width: 768px) {
    .reviews-analytics-panel {
      grid-template-columns: 1fr;
      gap: 24px;
    }
    .sentiment-analysis-col.border-left {
      border-left: none;
      border-top: 1px solid rgba(255, 255, 255, 0.05);
      padding-left: 0;
      padding-top: 24px;
    }
  }
</style>

<svelte:window onkeydown={handleKeyDown} />

{#if isLightboxOpen}
  <div 
    class="lightbox-overlay fade-in" 
    onclick={() => isLightboxOpen = false}
    role="button"
    tabindex="0"
    onkeydown={(e) => e.key === "Escape" && (isLightboxOpen = false)}
  >
    <button class="lightbox-close-btn" onclick={() => isLightboxOpen = false} aria-label="Close Lightbox">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-x"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
    </button>
    
    <img 
      src={highResSrc || activeLowResSrc} 
      alt={product.title} 
      class="lightbox-img scale-in" 
      decoding="async"
    />
  </div>
{/if}
