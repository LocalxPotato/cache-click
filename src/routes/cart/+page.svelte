<script lang="ts">
  import { cart } from "$lib/Cart.svelte";
  import { session } from "$lib/Session.svelte";
  import { onMount } from "svelte";

  onMount(() => {
    // Restore scroll position
    window.scrollTo({ top: 0, behavior: "instant" });
  });
</script>

<div class="fullscreen-view-container glass fade-in">
  <div class="view-header-row border-bottom">
    <div class="header-title-group">
      <span class="status-pulse-indicator"></span>
      <div>
        <h2 class="view-title">PROCUREMENT REPORT</h2>
        <p class="view-subtitle">MODUS PROCUREMENT INVENTORY RECORD</p>
      </div>
    </div>
    <a class="close-view-btn glass" href="/" style="text-decoration: none;">
      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-arrow-left"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
      <span>Back to Catalog</span>
    </a>
  </div>

  {#if cart.items.length === 0}
    <div class="empty-view-state">
      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-shopping-bag"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line><path d="M16 10a4 4 0 0 1-8 0"></path></svg>
      <p>Your procurement inventory is empty.</p>
      <a class="shop-action-btn glow-btn" href="/" style="text-decoration: none;">Continue Browsing</a>
    </div>
  {:else}
    <div class="cart-spreadsheet-wrapper">
      <table class="cart-spreadsheet">
        <thead>
          <tr>
            <th>ITEM DETAILS</th>
            <th>VARIANTS</th>
            <th>UNIT PRICE</th>
            <th>QUANTITY</th>
            <th>TOTAL</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {#each cart.items as item (item.product.id + '-' + (item.color || '') + '-' + (item.size || ''))}
            <tr class="cart-row fade-in">
              <td class="item-cell">
                <img src={item.product.lowResImage} alt={item.product.title} class="spreadsheet-img" decoding="async" />
                <div>
                  <h4 class="spreadsheet-title">{item.product.title}</h4>
                  <span class="spreadsheet-category">{item.product.category}</span>
                </div>
              </td>
              <td class="variant-cell">
                <div class="variant-chips-row">
                  {#if item.color}
                    <span class="spreadsheet-variant-chip">{item.color}</span>
                  {/if}
                  {#if item.size}
                    <span class="spreadsheet-variant-chip">{item.size}</span>
                  {/if}
                  {#if !item.color && !item.size}
                    <span class="spreadsheet-variant-chip muted">N/A</span>
                  {/if}
                </div>
              </td>
              <td class="price-cell">${item.product.price.toFixed(2)}</td>
              <td class="qty-cell">
                <div class="qty-controller glass">
                  <button class="qty-btn" onclick={() => cart.updateQuantity(item.product.id, item.quantity - 1, item.color, item.size)} disabled={item.quantity <= 1}>-</button>
                  <span class="qty-value">{item.quantity}</span>
                  <button class="qty-btn" onclick={() => cart.updateQuantity(item.product.id, item.quantity + 1, item.color, item.size)}>+</button>
                </div>
              </td>
              <td class="total-cell">${(item.product.price * item.quantity).toFixed(2)}</td>
              <td class="actions-cell">
                <button class="delete-row-btn" onclick={() => cart.remove(item.product.id, item.color, item.size)} title="Remove Item">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-trash-2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                </button>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <div class="cart-billing-footer border-top">
      <div class="billing-summary-block">
        <div class="summary-line">
          <span class="summary-lbl">SUBTOTAL REPORT</span>
          <span class="summary-val">${cart.subtotal.toFixed(2)}</span>
        </div>
        <div class="summary-line">
          <span class="summary-lbl">SECURE DISPATCH FEES</span>
          <span class="summary-val">FREE / AE-NODE</span>
        </div>
        <div class="summary-line total-line border-top">
          <span class="summary-lbl font-bold">TOTAL PROVISION</span>
          <span class="summary-val font-extrabold">${cart.subtotal.toFixed(2)}</span>
        </div>
      </div>
      
      <div class="checkout-action-row">
        {#if session.currentUser}
          <a class="proceed-btn glow-btn" href="/checkout" style="text-decoration: none; display: inline-flex; align-items: center; gap: 8px;">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-shield"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
            <span>PROCEED TO SHIPPING DETAILS</span>
          </a>
        {:else}
          <button class="proceed-btn glow-btn" onclick={() => session.isAuthModalOpen = true}>
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-user-check"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="8.5" cy="7" r="4"></circle><polyline points="17 11 19 13 23 9"></polyline></svg>
            <span>SIGN IN TO COMPLETE ORDER</span>
          </button>
        {/if}
      </div>
    </div>
  {/if}
</div>

<style>
  /* Fullscreen View Overlays (Cart, Checkout, Payment, Dashboard) */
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

  /* Empty Views */
  .empty-view-state {
    padding: 60px 24px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
    color: var(--text-secondary);
  }

  .empty-view-state p {
    font-size: 0.85rem;
    letter-spacing: 0.02em;
  }

  .shop-action-btn {
    padding: 10px 24px;
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    cursor: pointer;
    border-radius: 20px;
  }

  /* Wide Cart Spreadsheet */
  .cart-spreadsheet-wrapper {
    width: 100%;
    overflow-x: auto;
  }

  .cart-spreadsheet {
    width: 100%;
    border-collapse: collapse;
    text-align: left;
  }

  .cart-spreadsheet th {
    font-size: 0.62rem;
    font-weight: 700;
    color: var(--text-muted);
    letter-spacing: 0.1em;
    padding: 12px 16px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.05);
    text-transform: uppercase;
  }

  .cart-spreadsheet td {
    padding: 20px 16px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.03);
    vertical-align: middle;
  }

  .item-cell {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  .spreadsheet-img {
    width: 56px;
    height: 56px;
    object-fit: cover;
    border-radius: 6px;
    border: 1px solid var(--border-glass);
    background: rgba(255, 255, 255, 0.01);
  }

  .spreadsheet-title {
    font-size: 0.9rem;
    font-weight: 600;
    color: #ffffff;
    margin: 0;
  }

  .spreadsheet-category {
    font-size: 0.58rem;
    font-weight: 700;
    color: var(--text-muted);
    letter-spacing: 0.05em;
    text-transform: uppercase;
    margin-top: 4px;
    display: inline-block;
  }

  .variant-chips-row {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }

  .spreadsheet-variant-chip {
    font-size: 0.58rem;
    font-weight: 700;
    color: var(--text-secondary);
    background: rgba(255, 255, 255, 0.02);
    border: 1px solid var(--border-glass);
    padding: 2px 8px;
    border-radius: 4px;
    text-transform: uppercase;
  }

  .spreadsheet-variant-chip.muted {
    opacity: 0.4;
  }

  .price-cell, .total-cell {
    font-family: var(--font-heading);
    font-size: 0.95rem;
    font-weight: 700;
    color: #ffffff;
  }

  .qty-controller {
    display: inline-flex;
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
    width: 28px;
    height: 28px;
    font-size: 0.9rem;
    cursor: pointer;
    transition: var(--transition-fast);
  }

  .qty-btn:hover:not(:disabled) {
    background: rgba(255, 255, 255, 0.05);
    color: #ffffff;
  }

  .qty-value {
    font-size: 0.78rem;
    font-weight: 700;
    color: #ffffff;
    width: 28px;
    text-align: center;
  }

  .delete-row-btn {
    background: transparent;
    border: none;
    color: var(--text-muted);
    cursor: pointer;
    transition: var(--transition-fast);
    padding: 6px;
    border-radius: 4px;
  }

  .delete-row-btn:hover {
    color: #ff5555;
    background: rgba(255, 85, 85, 0.05);
  }

  /* Cart Billing Footer */
  .cart-billing-footer {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    padding-top: 24px;
    gap: 32px;
    flex-wrap: wrap;
  }

  .billing-summary-block {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 280px;
  }

  .summary-line {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 0.72rem;
    color: var(--text-secondary);
  }

  .summary-val {
    font-family: var(--font-heading);
    font-size: 0.88rem;
    font-weight: 700;
    color: #ffffff;
  }

  .summary-line.total-line {
    padding-top: 14px;
    margin-top: 4px;
  }

  .summary-line.total-line .summary-lbl {
    font-size: 0.8rem;
    color: #ffffff;
  }

  .summary-line.total-line .summary-val {
    font-size: 1.3rem;
  }

  .checkout-action-row {
    align-self: flex-end;
  }

  .proceed-btn {
    padding: 14px 28px;
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    border-radius: 4px;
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
    .cart-spreadsheet th {
      padding: 8px 6px;
      font-size: 0.55rem;
    }
    .cart-spreadsheet td {
      padding: 12px 6px;
    }
    .spreadsheet-img {
      width: 36px;
      height: 36px;
    }
    .spreadsheet-title {
      font-size: 0.78rem;
    }
    .qty-btn {
      width: 20px;
      height: 20px;
    }
    .qty-value {
      width: 20px;
      font-size: 0.7rem;
    }
    .price-cell, .total-cell {
      font-size: 0.8rem;
    }
  }
</style>
