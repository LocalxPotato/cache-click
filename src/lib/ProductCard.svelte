<script lang="ts">
  import { onMount } from "svelte";
  import type { Product } from "./ProductDatabase";

  // Svelte 5 props definition
  let {
    product = null,
    isPrefetched = false,
    skeleton = false,
    onHoverPrefetch = () => {},
    onSelect = () => {},
  } = $props<{
    product?: Product | null;
    isPrefetched?: boolean;
    skeleton?: boolean;
    onHoverPrefetch?: (id: string) => void;
    onSelect?: (product: Product) => void;
  }>();

  let isHovered = $state(false);
  let hoverTimeout: any = null;
  let cardElement = $state<HTMLElement | null>(null);
  let isVisible = $state(false);

  function handleMouseEnter() {
    if (skeleton || !product) return;
    isHovered = true;
    if (hoverTimeout) clearTimeout(hoverTimeout);
    hoverTimeout = setTimeout(() => {
      onHoverPrefetch(product.id);
    }, 150); // 150ms debounce threshold for intentional interaction
  }

  function handleMouseLeave() {
    if (skeleton || !product) return;
    isHovered = false;
    if (hoverTimeout) {
      clearTimeout(hoverTimeout);
      hoverTimeout = null;
    }
  }

  onMount(() => {
    if (skeleton || !product || typeof window === "undefined" || !("IntersectionObserver" in window)) {
      isVisible = true;
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry.isIntersecting) {
          isVisible = true;
          observer.disconnect();
        }
      },
      {
        rootMargin: "0px 0px 500px 0px" // Load images when they are on screen or up to 2 rows below
      }
    );

    if (cardElement) {
      observer.observe(cardElement);
    }

    return () => {
      observer.disconnect();
    };
  });
</script>

{#if skeleton}
  <div class="product-card skeleton-card glass">
    <!-- Card Image Container -->
    <div class="image-wrapper">
      <div class="skeleton-shimmer skeleton-image"></div>
    </div>

    <!-- Card Info -->
    <div class="card-content">
      <div class="category-row">
        <span class="skeleton-shimmer skeleton-tag-placeholder"></span>
        <div class="skeleton-shimmer skeleton-rating-placeholder"></div>
      </div>

      <div class="skeleton-shimmer skeleton-title-placeholder"></div>
      <div class="skeleton-shimmer skeleton-tagline-placeholder"></div>
      <div class="skeleton-shimmer skeleton-tagline-placeholder short"></div>

      <div class="price-row">
        <span class="skeleton-shimmer skeleton-price-placeholder"></span>
        <div class="skeleton-shimmer skeleton-btn-placeholder"></div>
      </div>
    </div>
  </div>
{:else if product}
  <div
    bind:this={cardElement}
    class="product-card glass will-change-transform {isHovered
      ? 'hovered'
      : ''}"
    onmouseenter={handleMouseEnter}
    onmouseleave={handleMouseLeave}
    onfocus={handleMouseEnter}
    onblur={handleMouseLeave}
    onclick={() => onSelect(product)}
    role="button"
    tabindex="0"
    onkeydown={(e) => e.key === "Enter" && onSelect(product)}
  >
    <!-- Card Image Container -->
    <div class="image-wrapper">
      {#if isVisible}
        <img
          src={product.lowResImage}
          alt={product.title}
          class="product-img fade-in"
          decoding="async"
        />
      {:else}
        <!-- Shimmering placeholder until visible -->
        <div class="image-placeholder skeleton-shimmer"></div>
      {/if}

      <!-- Speed Badges -->
      <div class="badge-container">
        <span class="badge low-res-badge">360p WebP</span>
        {#if isPrefetched}
          <span class="badge prefetched-badge fade-in">
            <span class="ping-dot"></span>
            Prefetched
          </span>
        {/if}
      </div>

      <!-- Hover overlay indicator -->
      <div class="overlay-glow"></div>
    </div>

    <!-- Card Info -->
    <div class="card-content">
      <div class="category-row">
        <span class="category-tag">{product.category}</span>
        <div class="rating-badge">
          <span class="star">★</span>
          <span>{product.rating}</span>
        </div>
      </div>

      <h4 class="product-title">{product.title}</h4>
      <p class="product-tagline">{product.shortDescription}</p>

      <div class="price-row">
        <span class="price-val">${product.price.toFixed(2)}</span>
        <button class="buy-btn">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="feather feather-arrow-right"
            ><line x1="5" y1="12" x2="19" y2="12"></line><polyline
              points="12 5 19 12 12 19"
            ></polyline></svg
          >
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .product-card {
    display: flex;
    flex-direction: column;
    overflow: hidden;
    cursor: pointer;
    text-align: left;
    height: 100%;
    transform: translateY(0);
  }

  .product-card.hovered {
    transform: translateY(-6px);
  }

  .image-wrapper {
    position: relative;
    width: 100%;
    padding-top: 80%; /* 5:4 aspect ratio */
    overflow: hidden;
    background: rgba(255, 255, 255, 0.02);
  }

  .image-placeholder {
    position: absolute;
    inset: 0;
    background: var(--skeleton-bg);
  }

  .product-img {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.6s cubic-bezier(0.25, 0.8, 0.25, 1);
  }

  .product-card.hovered .product-img {
    transform: scale(1.08);
  }

  .badge-container {
    position: absolute;
    top: 12px;
    left: 12px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    z-index: 10;
  }

  .badge {
    font-size: 0.6rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    padding: 4px 8px;
    border-radius: 6px;
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
  }

  .low-res-badge {
    background: var(--bg-card);
    color: var(--text-secondary);
    border: 1px solid var(--border-glass);
  }

  .prefetched-badge {
    background: rgba(128, 128, 128, 0.08);
    color: var(--text-primary);
    border: 1px solid var(--border-glass);
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .ping-dot {
    width: 5px;
    height: 5px;
    background: var(--text-primary);
    border-radius: 50%;
    display: inline-block;
  }

  .overlay-glow {
    position: absolute;
    inset: 0;
    background: radial-gradient(
      circle at 50% 50%,
      rgba(255, 255, 255, 0.04) 0%,
      transparent 70%
    );
    opacity: 0;
    transition: var(--transition-smooth);
    pointer-events: none;
    z-index: 2;
  }

  .product-card.hovered .overlay-glow {
    opacity: 1;
  }

  .card-content {
    padding: 16px;
    display: flex;
    flex-direction: column;
    flex-grow: 1;
  }

  .category-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
  }

  .category-tag {
    font-size: 0.65rem;
    font-weight: 700;
    color: var(--text-secondary);
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .rating-badge {
    display: flex;
    align-items: center;
    gap: 3px;
    font-size: 0.7rem;
    font-weight: 600;
    color: var(--text-secondary);
  }

  .star {
    color: var(--text-muted);
  }

  .product-title {
    font-size: 1.05rem;
    font-weight: 600;
    margin-bottom: 6px;
    color: var(--text-primary);
  }

  .product-tagline {
    font-size: 0.75rem;
    color: var(--text-secondary);
    line-height: 1.4;
    margin-bottom: 16px;
    flex-grow: 1;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .price-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-top: 1px solid var(--border-glass);
    padding-top: 12px;
  }

  .price-val {
    font-family: var(--font-heading);
    font-size: 1.15rem;
    font-weight: 700;
    color: var(--text-primary);
  }

  .buy-btn {
    background: rgba(128, 128, 128, 0.02);
    border: 1px solid var(--border-glass);
    border-radius: 8px;
    color: var(--text-primary);
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: var(--transition-fast);
  }

  .buy-btn svg {
    width: 14px;
    height: 14px;
    transition: transform 0.2s ease;
  }

  .product-card:hover .buy-btn {
    background: var(--text-primary);
    border-color: var(--text-primary);
    color: var(--bg-main);
  }

  .product-card:hover .buy-btn svg {
    transform: translateX(2px);
  }

  /* Skeleton Card Placeholders */
  .skeleton-card {
    pointer-events: none;
    cursor: default;
    width: 100%;
  }

  .skeleton-shimmer {
    background: var(--skeleton-bg);
    background-size: 200% 100%;
    animation: shimmer 1.5s infinite linear;
    border-radius: 4px;
  }

  .skeleton-image {
    position: absolute;
    inset: 0;
    border-radius: 0;
  }

  .skeleton-tag-placeholder {
    width: 60px;
    height: 12px;
  }

  .skeleton-rating-placeholder {
    width: 32px;
    height: 12px;
  }

  .skeleton-title-placeholder {
    width: 80%;
    height: 18px;
    margin-bottom: 8px;
    margin-top: 4px;
  }

  .skeleton-tagline-placeholder {
    width: 100%;
    height: 10px;
    margin-bottom: 6px;
  }

  .skeleton-tagline-placeholder.short {
    width: 60%;
    margin-bottom: 16px;
  }

  .skeleton-price-placeholder {
    width: 55px;
    height: 18px;
  }

  .skeleton-btn-placeholder {
    width: 32px;
    height: 32px;
    border-radius: 8px;
  }
  /* Mobile Optimization */
  @media (max-width: 500px) {
    .card-content {
      padding: 10px;
    }
    .product-title {
      font-size: 0.9rem;
      margin-bottom: 4px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .category-tag {
      font-size: 0.58rem;
    }
    .rating-badge {
      font-size: 0.65rem;
    }
    .product-tagline {
      font-size: 0.7rem;
      margin-bottom: 12px;
    }
    .price-val {
      font-size: 0.95rem;
    }
    .buy-btn {
      width: 28px;
      height: 28px;
      border-radius: 6px;
    }
    .price-row {
      padding-top: 8px;
    }
  }
</style>
