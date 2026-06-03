<script lang="ts">
  import { cart } from "$lib/Cart.svelte";
  import { session } from "$lib/Session.svelte";
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import PocketBase from "pocketbase";

  // Form states
  let shippingName = $state("");
  let shippingAddress = $state("");
  let shippingPhone = $state("");

  let paymentMethod = $state<"bKash" | "Nagad">("bKash");
  let senderNumber = $state("");
  let transactionId = $state("");
  let paymentError = $state<string | null>(null);
  let isPaymentSubmitting = $state(false);
  let isPaymentSuccess = $state(false);

  onMount(() => {
    window.scrollTo({ top: 0, behavior: "instant" });

    // Validate checkout path integrity
    if (!session.currentUser || cart.items.length === 0) {
      goto("/cart");
      return;
    }

    shippingName = localStorage.getItem("modus-checkout-name") || "";
    shippingAddress = localStorage.getItem("modus-checkout-address") || "";
    shippingPhone = localStorage.getItem("modus-checkout-phone") || "";

    if (!shippingName || !shippingAddress || !shippingPhone) {
      goto("/checkout");
    }
  });

  async function handleSubmitPayment(e: SubmitEvent) {
    e.preventDefault();
    if (!session.currentUser) return;
    if (cart.items.length === 0) return;

    if (!senderNumber.trim()) {
      paymentError = "Sender Mobile financial wallet number is required.";
      return;
    }
    if (!transactionId.trim()) {
      paymentError = "Unique transaction ID (TxnID) is required.";
      return;
    }

    isPaymentSubmitting = true;
    paymentError = null;

    try {
      const pb = new PocketBase(session.pocketbaseUrl);
      
      const orderItems = cart.items.map(item => ({
        productId: item.product.id,
        title: item.product.title,
        price: item.product.price,
        quantity: item.quantity,
        color: item.color || "",
        size: item.size || ""
      }));

      const newOrder = await pb.collection("orders").create({
        user: session.currentUser.id,
        items: orderItems,
        total: cart.subtotal,
        paymentMethod,
        senderNumber,
        transactionId,
        status: "pending_verification",
        shippingName,
        shippingAddress,
        shippingPhone
      });

      console.log("[Payment Gateway] Standalone Order placed successfully:", newOrder.id);
      
      isPaymentSuccess = true;
      
      localStorage.removeItem("modus-checkout-name");
      localStorage.removeItem("modus-checkout-address");
      localStorage.removeItem("modus-checkout-phone");

      // Clear Shopping Cart Store
      cart.clear();

      setTimeout(() => {
        goto("/dashboard");
      }, 3000);

    } catch (err: any) {
      console.error("[Payment Gateway] Submission error:", err);
      paymentError = err.response?.message || "Failed to create order transaction. Please check your network and details.";
    } finally {
      isPaymentSubmitting = false;
    }
  }
</script>

<div class="fullscreen-view-container glass fade-in">
  <div class="view-header-row border-bottom">
    <div class="header-title-group">
      <span class="status-pulse-indicator"></span>
      <div>
        <h2 class="view-title">SECURE MFS PAYMENT PORTAL</h2>
        <p class="view-subtitle">MANUAL WALLET TRANSACTION AUDIT</p>
      </div>
    </div>
    <a class="close-view-btn glass" href="/checkout" style="text-decoration: none;">
      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-arrow-left"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
      <span>Back to Shipping</span>
    </a>
  </div>

  <div class="payment-portal-grid">
    <div class="payment-instructions-panel glass">
      <h3 class="panel-header font-bold">MANUAL TRANSFER INSTRUCTIONS</h3>
      <p class="panel-desc">We process our mobile billing manually to bypass standard international exchange card fees. Please transfer your subtotal total securely:</p>
      
      <div class="total-pay-badge">
        <span>TOTAL DUE:</span>
        <strong>${cart.subtotal.toFixed(2)}</strong>
      </div>

      <div class="mfs-wallets-instructions">
        <div class="mfs-wallet-row">
          <span class="mfs-logo bkash">bKash</span>
          <div class="mfs-details">
            <span class="mfs-type">Send Money (Personal)</span>
            <strong class="mfs-num">01799-887766</strong>
          </div>
        </div>
        <div class="mfs-wallet-row border-top">
          <span class="mfs-logo nagad">Nagad</span>
          <div class="mfs-details">
            <span class="mfs-type">Send Money (Personal)</span>
            <strong class="mfs-num">01988-776655</strong>
          </div>
        </div>
      </div>

      <div class="instruction-notice">
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-info"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
        <span>Please complete the transfer from your personal bKash/Nagad app, then input the sender wallet number and the SMS Transaction ID (TxnID) on the right panel to secure catalog validation.</span>
      </div>
    </div>

    <div class="payment-submit-panel glass">
      <h3 class="panel-header font-bold">SUBMIT TRANSACTION AUDIT</h3>
      
      {#if isPaymentSuccess}
        <div class="checkout-success-banner fade-in">
          <div class="success-icon-badge">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-check-circle"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
          </div>
          <h4>PROCUREMENT REPORTED</h4>
          <p>Order submitted successfully under Transaction verification log. Redirecting to Dashboard...</p>
        </div>
      {:else}
        <form class="payment-details-form" onsubmit={handleSubmitPayment}>
          {#if paymentError}
            <div class="form-error-banner fade-in">{paymentError}</div>
          {/if}

          <div class="form-input-group">
            <span class="form-lbl">SELECT PAYMENT CHANNEL</span>
            <div class="mfs-selector-row">
              <button type="button" class="mfs-select-btn glass" class:active={paymentMethod === "bKash"} onclick={() => paymentMethod = "bKash"}>bKash Transfer</button>
              <button type="button" class="mfs-select-btn glass" class:active={paymentMethod === "Nagad"} onclick={() => paymentMethod = "Nagad"}>Nagad Transfer</button>
            </div>
          </div>

          <div class="form-input-group">
            <label class="form-lbl" for="sender-number">SENDER MOBILE FINANCIAL ACCOUNT</label>
            <input type="tel" id="sender-number" placeholder="Enter your 11-digit wallet number" class="checkout-form-input glass" bind:value={senderNumber} required />
          </div>

          <div class="form-input-group">
            <label class="form-lbl" for="transaction-id">TRANSACTION ID (TxnID)</label>
            <input type="text" id="transaction-id" placeholder="Enter transaction hash (e.g. BK883719XA)" class="checkout-form-input hash-input glass" bind:value={transactionId} required />
          </div>

          <button type="submit" class="submit-order-btn glow-btn" disabled={isPaymentSubmitting}>
            {#if isPaymentSubmitting}
              <span class="payment-loader-spinner"></span>
              <span>VERIFYING CRYPTO-HASH...</span>
            {:else}
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-lock"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
              <span>CONFIRM SECURE PROCUREMENT</span>
            {/if}
          </button>
        </form>
      {/if}
    </div>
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

  .payment-portal-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    gap: 28px;
  }

  .payment-instructions-panel, .payment-submit-panel {
    padding: 24px;
    border: 1px solid var(--border-glass) !important;
    border-radius: 8px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    box-sizing: border-box;
  }

  .panel-header {
    font-size: 0.88rem;
    letter-spacing: 0.08em;
    color: #ffffff;
    margin: 0;
    text-transform: uppercase;
    text-align: left;
  }

  .panel-desc {
    font-size: 0.78rem;
    color: var(--text-secondary);
    line-height: 1.5;
    margin: 0;
    text-align: left;
  }

  .total-pay-badge {
    background: rgba(255, 255, 255, 0.02);
    border: 1px solid var(--border-glass);
    padding: 16px;
    border-radius: 6px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 0.75rem;
    color: var(--text-secondary);
  }

  .total-pay-badge strong {
    font-family: var(--font-heading);
    font-size: 1.4rem;
    color: #ffffff;
  }

  .mfs-wallets-instructions {
    display: flex;
    flex-direction: column;
    background: rgba(255, 255, 255, 0.01);
    border: 1px solid rgba(255, 255, 255, 0.03);
    border-radius: 6px;
  }

  .mfs-wallet-row {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 16px;
  }

  .mfs-logo {
    font-size: 0.72rem;
    font-weight: 800;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    padding: 4px 10px;
    border-radius: 4px;
    width: 65px;
    text-align: center;
    box-sizing: border-box;
  }

  .mfs-logo.bkash {
    background: #e11471;
    color: #ffffff;
  }

  .mfs-logo.nagad {
    background: #f47023;
    color: #ffffff;
  }

  .mfs-details {
    display: flex;
    flex-direction: column;
    gap: 4px;
    text-align: left;
  }

  .mfs-type {
    font-size: 0.58rem;
    color: var(--text-muted);
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }

  .mfs-num {
    font-family: var(--font-heading);
    font-size: 0.95rem;
    color: #ffffff;
    letter-spacing: 0.03em;
  }

  .instruction-notice {
    display: flex;
    gap: 10px;
    font-size: 0.68rem;
    color: var(--text-muted);
    line-height: 1.4;
    padding: 12px;
    background: rgba(255, 255, 255, 0.01);
    border-radius: 6px;
    text-align: left;
  }

  .instruction-notice svg {
    flex-shrink: 0;
    margin-top: 2px;
  }

  .mfs-selector-row {
    display: flex;
    gap: 10px;
  }

  .mfs-select-btn {
    flex: 1;
    padding: 12px;
    font-size: 0.72rem;
    font-weight: 700;
    color: var(--text-secondary);
    cursor: pointer;
    text-align: center;
  }

  .mfs-select-btn:hover {
    color: #ffffff;
    border-color: rgba(255, 255, 255, 0.5);
  }

  .mfs-select-btn.active {
    background: #ffffff;
    color: #000000;
    border-color: #ffffff;
    box-shadow: 0 0 10px rgba(255, 255, 255, 0.15);
  }

  .checkout-success-banner {
    flex-grow: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 40px 16px;
    gap: 12px;
    color: #ffffff;
  }

  .success-icon-badge {
    color: #ffffff;
    animation: successPulse 2s infinite alternate;
    margin-bottom: 8px;
  }

  .checkout-success-banner h4 {
    font-size: 0.95rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    margin: 0;
  }

  .checkout-success-banner p {
    font-size: 0.72rem;
    color: var(--text-secondary);
    line-height: 1.5;
    margin: 0;
  }

  .payment-details-form {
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

  .submit-order-btn {
    width: 100%;
    padding: 14px;
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    margin-top: 8px;
    cursor: pointer;
  }

  .payment-loader-spinner {
    width: 12px;
    height: 12px;
    border: 2px solid rgba(255, 255, 255, 0.1);
    border-top-color: #ffffff;
    border-radius: 50%;
    display: inline-block;
    animation: spin 0.8s infinite linear;
    margin-right: 8px;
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
