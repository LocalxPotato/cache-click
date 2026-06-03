<script lang="ts">
  import { cart } from "./Cart.svelte";

  let isCheckingOut = $state(false);
  let checkoutSuccess = $state(false);

  function handleQuantityChange(id: string, qty: number, color?: string, size?: string) {
    cart.updateQuantity(id, qty, color, size);
  }

  function handleRemove(id: string, color?: string, size?: string) {
    cart.remove(id, color, size);
  }

  function handleCheckout() {
    if (cart.items.length === 0) return;
    cart.isOpen = false;
    if (typeof document !== "undefined") {
      document.dispatchEvent(new CustomEvent("open-fullscreen-cart"));
    }
  }
</script>

{#if cart.isOpen}
  <!-- Backdrop click closes drawer -->
  <div 
    class="cart-backdrop fade-in" 
    onclick={() => cart.isOpen = false}
    role="button"
    tabindex="0"
    onkeydown={(e) => e.key === "Escape" && (cart.isOpen = false)}
  >
    <div 
      class="cart-drawer glass slide-in-right" 
      onclick={(e) => e.stopPropagation()}
      role="button"
      tabindex="-1"
      onkeydown={() => {}}
    >
      <!-- Cart Header -->
      <div class="cart-header border-bottom">
        <div class="header-left">
          <div class="status-pulse"></div>

          <div>
            <h3>MY CART REPORT</h3>
            <p class="subtitle">MODUS PROCUREMENT INVENTORY</p>
          </div>
        </div>
        <button 
          class="close-btn" 
          onclick={() => cart.isOpen = false} 
          aria-label="Close Cart"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-x"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
      </div>

      <!-- Checkout overlays -->
      {#if checkoutSuccess}
        <div class="checkout-success-view fade-in">
          <div class="success-icon-wrapper">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-check-circle"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
          </div>
          <h4>PROCUREMENT COMPLETED</h4>
          <p class="success-subtitle">MODUS ORDER RECORDED SUCCESSFULLY</p>
          <div class="success-telemetry">
            <span>DISPATCHING FROM LOCAL NODES</span>
            <span class="pulse-dot active"></span>
          </div>
        </div>
      {:else}
        <!-- Cart Items List -->
        <div class="cart-body">
          {#if cart.items.length === 0}
            <div class="empty-cart-state fade-in">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-shopping-bag"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line><path d="M16 10a4 4 0 0 1-8 0"></path></svg>
              <p>Your procurement inventory is empty.</p>
              <button class="shop-action glass" onclick={() => cart.isOpen = false}>Continue Browsing</button>
            </div>
          {:else}
            <div class="items-list">
              {#each cart.items as item (item.product.id + '-' + (item.color || '') + '-' + (item.size || ''))}
                <div class="cart-item glass fade-in">
                  <img 
                    src={item.product.lowResImage} 
                    alt={item.product.title} 
                    class="item-img"
                    decoding="async"
                  />
                  <div class="item-info">
                    <h4 class="item-title">{item.product.title}</h4>
                    
                    <!-- Display options if present -->
                    {#if item.color || item.size}
                      <div class="item-variants">
                        {#if item.color}
                          <span class="variant-tag">{item.color}</span>
                        {/if}
                        {#if item.size}
                          <span class="variant-tag">{item.size}</span>
                        {/if}
                      </div>
                    {/if}
                    
                    <span class="item-price">${(item.product.price * item.quantity).toFixed(2)}</span>
                  </div>

                  <!-- Item Actions (Quantity & Remove) -->
                  <div class="item-controls">
                    <div class="quantity-picker">
                      <button 
                        class="qty-btn" 
                        onclick={() => handleQuantityChange(item.product.id, item.quantity - 1, item.color, item.size)}
                        disabled={item.quantity <= 1}
                      >-</button>
                      <span class="qty-val">{item.quantity}</span>
                      <button 
                        class="qty-btn" 
                        onclick={() => handleQuantityChange(item.product.id, item.quantity + 1, item.color, item.size)}
                      >+</button>
                    </div>
                    
                    <button 
                      class="remove-btn" 
                      onclick={() => handleRemove(item.product.id, item.color, item.size)}
                      title="Remove Item"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-trash"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                    </button>
                  </div>
                </div>
              {/each}
            </div>
          {/if}
        </div>

        <!-- Cart Footer -->
        {#if cart.items.length > 0}
          <div class="cart-footer border-top">
            <div class="summary-row">
              <span class="summary-label">SUBTOTAL REPORT</span>
              <span class="summary-val">${cart.subtotal.toFixed(2)}</span>
            </div>
            <button 
              class="checkout-btn glow-btn" 
              onclick={handleCheckout}
              disabled={isCheckingOut}
            >
              {#if isCheckingOut}
                <span class="checkout-spinner"></span>
                <span>PROCESSING SECURE SECURE CHECKOUT...</span>
              {:else}
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-shield"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
                <span>INITIATE PROCUREMENT</span>
              {/if}
            </button>
          </div>
        {/if}
      {/if}
    </div>
  </div>
{/if}

<style>
  .cart-backdrop {
    position: fixed;
    inset: 0;
    z-index: 20000;
    background: rgba(0, 0, 0, 0.7);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    display: flex;
    justify-content: flex-end;
    cursor: zoom-out;
  }

  .cart-drawer {
    background: rgba(10, 10, 10, 0.92) !important;
    border-left: 1px solid var(--border-glass) !important;
    border-top: none !important;
    border-bottom: none !important;
    border-right: none !important;
    width: 100%;
    max-width: 420px;
    height: 100%;
    box-shadow: -20px 0 60px rgba(0, 0, 0, 0.6);
    display: flex;
    flex-direction: column;
    cursor: default;
  }

  .border-bottom {
    border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  }

  .border-top {
    border-top: 1px solid rgba(255, 255, 255, 0.05);
  }

  .cart-header {
    padding: 24px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .header-left {
    display: flex;
    align-items: center;
    gap: 12px;
    text-align: left;
  }

  .status-pulse {
    width: 6px;
    height: 6px;
    background: #ffffff;
    border-radius: 50%;
    box-shadow: 0 0 8px #ffffff;
    animation: flash 1s infinite alternate;
  }

  .cart-header h3 {
    font-size: 0.95rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    margin: 0;
    color: #ffffff;
  }

  .subtitle {
    font-size: 0.55rem;
    font-weight: 700;
    color: var(--text-muted);
    letter-spacing: 0.15em;
    margin: 2px 0 0 0;
  }

  .close-btn {
    background: rgba(255, 255, 255, 0.02);
    border: 1px solid var(--border-glass);
    color: var(--text-secondary);
    width: 32px;
    height: 32px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: var(--transition-fast);
  }

  .close-btn:hover {
    color: #ffffff;
    border-color: #ffffff;
  }

  .cart-body {
    flex-grow: 1;
    overflow-y: auto;
    padding: 24px;
  }

  .empty-cart-state {
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
    color: var(--text-secondary);
  }

  .empty-cart-state p {
    font-size: 0.8rem;
    letter-spacing: 0.02em;
  }

  .shop-action {
    padding: 10px 20px;
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    cursor: pointer;
  }

  .items-list {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .cart-item {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 12px;
    background: rgba(255, 255, 255, 0.01) !important;
    border: 1px solid rgba(255, 255, 255, 0.04) !important;
    border-radius: 8px;
    text-align: left;
  }

  .item-img {
    width: 60px;
    height: 60px;
    object-fit: cover;
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.02);
    border: 1px solid var(--border-glass);
  }

  .item-info {
    flex-grow: 1;
    display: flex;
    flex-direction: column;
    gap: 4px;
    overflow: hidden;
  }

  .item-title {
    font-size: 0.85rem;
    font-weight: 600;
    color: #ffffff;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .item-variants {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }

  .variant-tag {
    font-size: 0.58rem;
    font-weight: 700;
    color: var(--text-muted);
    background: rgba(255, 255, 255, 0.02);
    border: 1px solid var(--border-glass);
    padding: 2px 6px;
    border-radius: 4px;
    text-transform: uppercase;
  }

  .item-price {
    font-family: var(--font-heading);
    font-size: 0.88rem;
    font-weight: 700;
    color: #ffffff;
  }

  .item-controls {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 10px;
    flex-shrink: 0;
  }

  .quantity-picker {
    display: flex;
    align-items: center;
    border: 1px solid var(--border-glass);
    background: rgba(255, 255, 255, 0.01);
    border-radius: 6px;
    overflow: hidden;
  }

  .qty-btn {
    background: transparent;
    border: none;
    color: var(--text-secondary);
    width: 24px;
    height: 24px;
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
    transition: var(--transition-fast);
  }

  .qty-btn:hover:not(:disabled) {
    color: #ffffff;
    background: rgba(255, 255, 255, 0.05);
  }

  .qty-btn:disabled {
    opacity: 0.2;
    cursor: not-allowed;
  }

  .qty-val {
    font-size: 0.72rem;
    font-weight: 700;
    color: #ffffff;
    width: 24px;
    text-align: center;
  }

  .remove-btn {
    background: transparent;
    border: 1px solid transparent;
    color: var(--text-muted);
    width: 24px;
    height: 24px;
    border-radius: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: var(--transition-fast);
  }

  .remove-btn:hover {
    color: #ff5555;
    background: rgba(255, 85, 85, 0.05);
    border-color: rgba(255, 85, 85, 0.15);
  }

  .cart-footer {
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    background: rgba(5, 5, 5, 0.5);
  }

  .summary-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .summary-label {
    font-size: 0.65rem;
    font-weight: 700;
    color: var(--text-muted);
    letter-spacing: 0.08em;
  }

  .summary-val {
    font-family: var(--font-heading);
    font-size: 1.25rem;
    font-weight: 800;
    color: #ffffff;
  }

  .checkout-btn {
    width: 100%;
    padding: 14px;
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    justify-content: center;
  }

  .checkout-spinner {
    width: 12px;
    height: 12px;
    border: 2px solid rgba(255, 255, 255, 0.1);
    border-top-color: #ffffff;
    border-radius: 50%;
    display: inline-block;
    animation: spin 0.8s infinite linear;
    margin-right: 8px;
  }

  /* Checkout success view styling */
  .checkout-success-view {
    flex-grow: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 40px 24px;
    color: #ffffff;
    text-align: center;
    gap: 14px;
  }

  .success-icon-wrapper {
    color: #ffffff;
    margin-bottom: 8px;
    animation: successPulse 2s infinite alternate;
  }

  .checkout-success-view h4 {
    font-size: 1rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    margin: 0;
  }

  .success-subtitle {
    font-size: 0.58rem;
    font-weight: 700;
    color: var(--text-muted);
    letter-spacing: 0.15em;
    text-transform: uppercase;
  }

  .success-telemetry {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.6rem;
    color: var(--text-secondary);
    letter-spacing: 0.05em;
    margin-top: 20px;
    border: 1px solid var(--border-glass);
    padding: 6px 12px;
    border-radius: 20px;
    background: rgba(255, 255, 255, 0.01);
  }

  .pulse-dot.active {
    background: #ffffff;
    box-shadow: 0 0 8px #ffffff;
    animation: pulseGlow 1.5s infinite;
  }

  /* Right slide-in animation */
  .slide-in-right {
    animation: slideInRight 0.38s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }

  @keyframes slideInRight {
    from { transform: translateX(100%); }
    to { transform: translateX(0); }
  }

  @keyframes successPulse {
    0% { transform: scale(1); filter: drop-shadow(0 0 0px rgba(255, 255, 255, 0)); }
    100% { transform: scale(1.05); filter: drop-shadow(0 0 10px rgba(255, 255, 255, 0.3)); }
  }

  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }

  @keyframes pulseGlow {
    0% { opacity: 0.4; }
    50% { opacity: 1; }
    100% { opacity: 0.4; }
  }
</style>
