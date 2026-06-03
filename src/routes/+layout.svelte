<script lang="ts">
  import '../index.css';
  import favicon from '$lib/assets/favicon.svg';
  import { onMount } from "svelte";
  import PocketBase from "pocketbase";
  import { page } from "$app/stores";
  import { goto } from "$app/navigation";
  import { session } from "$lib/Session.svelte";
  import { cart } from "$lib/Cart.svelte";
  import AuthModal from "$lib/AuthModal.svelte";
  import CartDrawer from "$lib/CartDrawer.svelte";

  let { children } = $props();

  // Cache and Telemetry states
  let PerformanceHUDComponent = $state<any>(null);
  let cacheMode = $state("checking"); // "checking" | "downloading" | "ready"
  let cacheProgress = $state(0);
  let totalKbDownloaded = $state(0);
  let totalSessionKbDownloaded = $state(0);
  let backgroundActivityLog = $state("Idle");

  // Telemetry HUD state
  let networkSpeed = $state("instant");
  let imageDelay = $state(0);
  let descriptionDelay = $state(0);
  let bandwidthSaved = $state(0);
  let cacheHitRate = $state(100);
  let activeConnections = $state(0);
  let avgResponseTime = $state(0);

  // User dropdown controller
  let isUserDropdownOpen = $state(false);

  const CACHE_NAME = "modus-cache-v1";

  async function verifyCacheIntegrityOnly() {
    if (typeof window === "undefined" || !("caches" in window)) {
      cacheMode = "ready";
      return;
    }

    cacheMode = "checking";
    backgroundActivityLog = "Verifying cache integrity...";
    try {
      const cache = await caches.open(CACHE_NAME);
      const keys = await cache.keys();
      cacheMode = "ready";
      cacheProgress = keys.length;
      
      let sizeBytes = 0;
      for (const req of keys) {
        const res = await cache.match(req);
        if (res) {
          const len = res.headers.get("content-length");
          if (len) sizeBytes += parseInt(len, 10);
        }
      }
      totalKbDownloaded = Math.round(sizeBytes / 1024);
      backgroundActivityLog = `Cache checked. ${keys.length} assets cached.`;
    } catch (err) {
      cacheMode = "ready";
    }
  }

  async function handleReconnect() {
    console.log("[Layout Reconnect] Reconnecting to PocketBase URL: " + session.pocketbaseUrl);
    try {
      const pb = new PocketBase(session.pocketbaseUrl);
      const health = await pb.health.check();
      session.isPbLive = health && health.code === 200;
    } catch (err) {
      session.isPbLive = false;
    }
    await verifyCacheIntegrityOnly();
  }

  onMount(async () => {
    // Dynamically load the developer HUD to keep the initial page bundle lightweight
    import("$lib/PerformanceHUD.svelte").then((module) => {
      PerformanceHUDComponent = module.default;
    });

    // Health check on PocketBase
    try {
      const pb = new PocketBase(session.pocketbaseUrl);
      const health = await pb.health.check();
      session.isPbLive = health && health.code === 200;
    } catch (err) {
      session.isPbLive = false;
    }
    await verifyCacheIntegrityOnly();

    // Listen for custom trigger-signin event
    document.addEventListener("trigger-signin", () => {
      session.isAuthModalOpen = true;
    });

    // Listen for custom trigger-reseed-ui-verify event to reload caches
    document.addEventListener("reseed-ui-verify", () => {
      verifyCacheIntegrityOnly();
    });
  });

  function handleLoginSuccess(user: any) {
    session.currentUser = user;
    console.log("[Layout Auth] Logged in successfully:", user.username);
  }

  function handleSignOut() {
    session.signOut();
    isUserDropdownOpen = false;
    goto("/");
  }
</script>

<svelte:head>
  <link rel="icon" href={favicon} />
</svelte:head>

<div class="store-root">
  <!-- Top Navigation & Cache Indicator Bar -->
  <header class="store-header glass">
    <div class="header-content">
      <a 
        href="/"
        class="logo-group" 
        style="cursor: pointer; user-select: none; text-decoration: none;"
      >
        <span class="logo-symbol">M</span>
        <h2 class="brand-name">MODUS</h2>
      </a>

      <!-- Live caching indicators & Theme Switcher -->
      <div
        class="cache-indicator-wrapper"
        style="display: flex; gap: 10px; align-items: center;"
      >
        {#if cacheMode === "checking"}
          <div class="cache-badge checking glass">
            <span class="badge-spinner"></span>
            <span>Verifying cache...</span>
          </div>
        {:else if cacheMode === "ready"}
          <div class="cache-badge cached-ready glass fade-in">
            <span class="status-dot"></span>
            <span
              >Cache: {cacheProgress} items ({totalKbDownloaded.toFixed(0)} KB)</span
            >
          </div>
        {/if}

        <button
          class="theme-toggle-btn glass"
          onclick={() => session.toggleTheme()}
          title="Switch Theme"
          style="display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 50%; cursor: pointer; padding: 0; background: rgba(255, 255, 255, 0.02); border: 1px solid var(--border-glass); color: var(--text-secondary); transition: var(--transition-fast);"
        >
          {#if session.theme === "dark"}
            <!-- Sun Icon (Outline) -->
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
              class="feather feather-sun"
              ><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>
          {:else}
            <!-- Moon Icon (Outline) -->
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
              class="feather feather-moon"
              ><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>
          {/if}
        </button>

        <!-- Shopping Cart Toggle -->
        <button
          class="cart-toggle-btn glass"
          onclick={() => cart.isOpen = !cart.isOpen}
          title="Shopping Cart"
          style="display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 50%; cursor: pointer; padding: 0; background: rgba(255, 255, 255, 0.02); border: 1px solid var(--border-glass); color: var(--text-secondary); transition: var(--transition-fast); position: relative;"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-shopping-cart"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
          {#if cart.totalItems > 0}
            <span class="cart-badge-count">{cart.totalItems}</span>
          {/if}
        </button>

        <!-- User Profile Auth Widget -->
        <div style="position: relative; display: flex; align-items: center; gap: 8px;">
          {#if session.currentUser}
            <button
              class="user-profile-btn glass"
              onclick={() => (isUserDropdownOpen = !isUserDropdownOpen)}
              title="User Account"
              style="display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 50%; cursor: pointer; padding: 0; background: rgba(255, 255, 255, 0.02); border: 1px solid var(--border-glass); color: var(--text-primary); transition: var(--transition-fast); font-size: 0.65rem; font-weight: 700; text-transform: uppercase;"
            >
              {session.currentUser.name ? session.currentUser.name.split(" ").map((n: string) => n[0]).join("").slice(0, 2) : session.currentUser.username.slice(0, 2)}
            </button>
            {#if isUserDropdownOpen}
              <div 
                class="user-dropdown glass fade-in"
                style="position: absolute; top: 40px; right: 0; background: rgba(10, 10, 10, 0.95); border: 1px solid var(--border-glass); border-radius: 8px; padding: 12px; min-width: 160px; z-index: 15000; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5); display: flex; flex-direction: column; gap: 8px; text-align: left;"
              >
                <div style="font-size: 0.6rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em;">Logged in as</div>
                <div style="font-size: 0.78rem; font-weight: 700; color: #ffffff; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">{session.currentUser.name || session.currentUser.username}</div>
                <div style="font-size: 0.68rem; color: var(--text-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">{session.currentUser.email}</div>
                <div style="width: 100%; height: 1px; background: rgba(255, 255, 255, 0.05); margin: 4px 0;"></div>
                <a
                  class="dashboard-link-btn glass"
                  href="/dashboard"
                  onclick={() => (isUserDropdownOpen = false)}
                  style="width: 100%; padding: 8px; font-size: 0.68rem; font-weight: 700; text-transform: uppercase; cursor: pointer; text-align: center; border: 1px solid var(--border-glass); background: rgba(255,255,255,0.02); color: var(--text-primary); transition: var(--transition-fast); margin-bottom: 4px; text-decoration: none; display: block; box-sizing: border-box;"
                >
                  My Dashboard
                </a>
                <button
                  class="signout-btn glow-btn"
                  onclick={handleSignOut}
                  style="width: 100%; padding: 8px; font-size: 0.68rem; font-weight: 700; text-transform: uppercase; cursor: pointer; justify-content: center;"
                >
                  Sign Out
                </button>
              </div>
            {/if}
          {:else}
            <button
              class="signin-header-btn glass"
              onclick={() => (session.isAuthModalOpen = true)}
              style="display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 50%; cursor: pointer; padding: 0; background: rgba(255, 255, 255, 0.02); border: 1px solid var(--border-glass); color: var(--text-secondary); transition: var(--transition-fast);"
              title="Sign In"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-user"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
            </button>
          {/if}
        </div>
      </div>
    </div>
  </header>

  <main class="main-content-layout">
    {@render children()}
  </main>

  <!-- Performance HUD -->
  {#if PerformanceHUDComponent}
    <PerformanceHUDComponent
      bind:networkSpeed
      bind:imageDelay
      bind:descriptionDelay
      bind:bandwidthSaved
      bind:cacheHitRate
      bind:activeConnections
      bind:avgResponseTime
      pocketbaseUrl={session.pocketbaseUrl}
      isPbLive={session.isPbLive}
      {backgroundActivityLog}
      {totalSessionKbDownloaded}
      onTriggerReconnect={handleReconnect}
    />
  {/if}

  <!-- Auth Modal -->
  <AuthModal 
    bind:isOpen={session.isAuthModalOpen}
    pocketbaseUrl={session.pocketbaseUrl}
    onSuccess={handleLoginSuccess}
    onClose={() => (session.isAuthModalOpen = false)}
  />

  <!-- Cart Slide-Over Drawer -->
  <CartDrawer />
</div>

<style>
  .store-root {
    min-height: 100vh;
    padding-bottom: 120px;
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
  }

  .store-header {
    width: 100%;
    position: sticky;
    top: 0;
    z-index: 100;
    border-radius: 0;
    border-bottom: 1px solid var(--border-glass);
    border-top: none;
    border-left: none;
    border-right: none;
    background: var(--bg-card);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    transition:
      background-color 0.4s ease,
      border-color 0.4s ease;
  }

  .header-content {
    max-width: 1200px;
    margin: 0 auto;
    padding: 16px 24px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
  }

  .cache-indicator-wrapper {
    display: flex !important;
    gap: 10px;
    align-items: center;
  }

  /* Cart Badge Count */
  .cart-badge-count {
    position: absolute;
    top: -5px;
    right: -5px;
    background: #ffffff;
    color: #000000;
    font-size: 0.58rem;
    font-weight: 800;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 0 8px rgba(255, 255, 255, 0.4);
  }

  .logo-group {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .logo-symbol {
    font-family: var(--font-heading);
    font-size: 1.4rem;
    font-weight: 700;
    color: var(--text-primary);
  }

  .brand-name {
    font-size: 0.95rem;
    letter-spacing: 0.15em;
    font-weight: 700;
    color: var(--text-primary);
    margin: 0;
  }

  .cache-badge {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 14px;
    font-size: 0.68rem;
    font-weight: 600;
    border-radius: 20px;
    border: 1px solid var(--border-glass);
  }

  .cache-badge.checking {
    background: rgba(128, 128, 128, 0.05);
    color: var(--text-secondary);
  }

  .badge-spinner {
    width: 10px;
    height: 10px;
    border: 2px solid var(--border-glass);
    border-top-color: var(--text-primary);
    border-radius: 50%;
    animation: spin 1s infinite linear;
  }

  .cache-badge.cached-ready {
    background: rgba(128, 128, 128, 0.05);
    color: var(--text-primary);
  }

  .status-dot {
    width: 6px;
    height: 6px;
    background: var(--text-primary);
    border-radius: 50%;
  }

  .main-content-layout {
    width: 100%;
    max-width: 1200px;
    padding: 40px 24px;
    flex-grow: 1;
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
  }

  .theme-toggle-btn:hover {
    color: var(--text-primary) !important;
    border-color: var(--border-glow) !important;
    background: rgba(128, 128, 128, 0.05) !important;
  }

  @media (max-width: 768px) {
    .header-content {
      padding: 10px 16px;
      flex-wrap: nowrap;
      gap: 8px;
    }
    .brand-name {
      display: none; /* Show only the premium logo symbol Æ on mobile! */
    }
    .cache-indicator-wrapper {
      justify-content: flex-end;
      gap: 6px;
    }
    .cache-badge {
      padding: 4px 8px;
      font-size: 0.6rem;
    }
  }

  @media (max-width: 600px) {
    .main-content-layout {
      padding: 24px 16px;
    }
  }

  @media (max-width: 400px) {
    .cache-badge {
      display: none !important; /* Hide cache badge on extremely narrow viewports to ensure buttons never wrap or overflow */
    }
  }
</style>
