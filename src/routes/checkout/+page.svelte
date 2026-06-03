<script lang="ts">
  import { cart } from "$lib/Cart.svelte";
  import { session } from "$lib/Session.svelte";
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";

  // Form states (restoring from local storage to keep state across page switches!)
  let shippingName = $state("");
  let shippingAddress = $state("");
  let shippingPhone = $state("");
  let checkoutError = $state<string | null>(null);

  onMount(() => {
    window.scrollTo({ top: 0, behavior: "instant" });

    // Validate that the user is logged in
    if (!session.currentUser) {
      goto("/cart");
      return;
    }

    // Default to user's name if empty
    shippingName = localStorage.getItem("modus-checkout-name") || session.currentUser.name || "";
    shippingAddress = localStorage.getItem("modus-checkout-address") || "";
    shippingPhone = localStorage.getItem("modus-checkout-phone") || "";
  });

  function handleProceedToPayment(e: SubmitEvent) {
    e.preventDefault();

    if (!shippingName.trim() || !shippingAddress.trim() || !shippingPhone.trim()) {
      checkoutError = "All shipping fields are required to secure dispatch routes.";
      return;
    }

    // Save inputs to persist them
    localStorage.setItem("modus-checkout-name", shippingName);
    localStorage.setItem("modus-checkout-address", shippingAddress);
    localStorage.setItem("modus-checkout-phone", shippingPhone);

    checkoutError = null;
    goto("/payment");
  }
</script>

<div class="fullscreen-view-container glass fade-in">
  <div class="view-header-row border-bottom">
    <div class="header-title-group">
      <span class="status-pulse-indicator"></span>
      <div>
        <h2 class="view-title">SECURE SHIPPING PROVISION</h2>
        <p class="view-subtitle">MODUS DISPATCH ROUTING ADDRESS</p>
      </div>
    </div>
    <a class="close-view-btn glass" href="/cart" style="text-decoration: none;">
      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-arrow-left"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
      <span>Back to Cart</span>
    </a>
  </div>

  <div class="checkout-form-container">
    <form class="checkout-details-form" onsubmit={handleProceedToPayment}>
      {#if checkoutError}
        <div class="form-error-banner fade-in">{checkoutError}</div>
      {/if}

      <div class="form-input-group">
        <label class="form-lbl" for="shipping-name">RECIPIENT FULL NAME</label>
        <input type="text" id="shipping-name" placeholder="Enter recipient's full legal name" class="checkout-form-input glass" bind:value={shippingName} required />
      </div>

      <div class="form-input-group">
        <label class="form-lbl" for="shipping-phone">CONTACT MOBILE PHONE (BD)</label>
        <input type="tel" id="shipping-phone" placeholder="e.g. 01711223344" class="checkout-form-input glass" bind:value={shippingPhone} required />
      </div>

      <div class="form-input-group">
        <label class="form-lbl" for="shipping-address">SHIPPING ADDRESS DIRECTORY</label>
        <textarea id="shipping-address" placeholder="Full street address, apartment, city, area zipcode" rows="4" class="checkout-form-input textarea glass" bind:value={shippingAddress} required></textarea>
      </div>

      <button type="submit" class="submit-shipping-btn glow-btn">
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-credit-card"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line></svg>
        <span>PROCEED TO PAYMENT GATEWAY</span>
      </button>
    </form>
  </div>
</div>

<style>
  .fullscreen-view-container {
    width: 100%;
    max-width: 1200px;
    margin: 0 auto;
    padding: 32px;
    background: rgba(10, 10, 10, 0.92) !important;
    border: 1px solid var(--border-glass) !important;
    border-radius: 12px;
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);
    text-align: left;
    display: flex;
    flex-direction: column;
    gap: 28px;
    box-sizing: border-box;
  }

  .view-header-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-bottom: 20px;
  }

  .header-title-group {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .status-pulse-indicator {
    width: 6px;
    height: 6px;
    background: #ffffff;
    border-radius: 50%;
    box-shadow: 0 0 8px #ffffff;
    animation: flash 1s infinite alternate;
  }

  .view-title {
    font-size: 1.15rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    margin: 0;
    color: #ffffff;
  }

  .view-subtitle {
    font-size: 0.58rem;
    font-weight: 700;
    color: var(--text-muted);
    letter-spacing: 0.15em;
    margin: 4px 0 0 0;
  }

  .close-view-btn {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 16px;
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    color: var(--text-secondary);
    cursor: pointer;
    border-radius: 20px;
  }

  .close-view-btn:hover {
    color: #ffffff;
    border-color: #ffffff;
    background: rgba(255, 255, 255, 0.04);
  }

  .checkout-form-container {
    width: 100%;
    max-width: 560px;
    margin: 0 auto;
  }

  .checkout-details-form {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .form-lbl {
    font-size: 0.62rem;
    font-weight: 700;
    color: var(--text-muted);
    letter-spacing: 0.1em;
    text-transform: uppercase;
    margin-bottom: 8px;
    display: block;
    text-align: left;
  }

  .checkout-form-input {
    width: 100%;
    padding: 12px 16px;
    background: rgba(255, 255, 255, 0.02) !important;
    border: 1px solid var(--border-glass) !important;
    color: #ffffff !important;
    font-size: 0.85rem;
    font-family: var(--font-body);
    border-radius: 6px;
    outline: none;
    transition: var(--transition-fast);
    box-sizing: border-box;
  }

  .checkout-form-input:focus {
    border-color: #ffffff;
    background: rgba(255, 255, 255, 0.04) !important;
  }

  .checkout-form-input.textarea {
    resize: vertical;
  }

  .form-error-banner {
    padding: 10px 16px;
    font-size: 0.75rem;
    font-weight: 600;
    background: rgba(255, 85, 85, 0.08);
    border: 1px solid rgba(255, 85, 85, 0.15);
    color: #ff8888;
    border-radius: 6px;
    text-align: center;
  }

  .submit-shipping-btn {
    width: 100%;
    padding: 14px;
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    margin-top: 8px;
    cursor: pointer;
  }

  @media (max-width: 600px) {
    .fullscreen-view-container {
      padding: 16px;
      margin-top: 20px;
      gap: 20px;
    }
    .view-header-row {
      flex-direction: column;
      align-items: flex-start;
      gap: 12px;
    }
    .close-view-btn {
      width: 100%;
      justify-content: center;
    }
  }
</style>
