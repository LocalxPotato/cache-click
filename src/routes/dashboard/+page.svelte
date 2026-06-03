<script lang="ts">
  import { session } from "$lib/Session.svelte";
  import { onMount, onDestroy } from "svelte";
  import { goto } from "$app/navigation";
  import PocketBase from "pocketbase";

  import { cart } from "$lib/Cart.svelte";

  // Active dashboard tab state (default to profile editing!)
  let activeDashboardTab = $state<"profile" | "history" | "cart">("profile");

  // User Profile manager states
  let profileName = $state("");
  let profileEmail = $state("");
  let profileSuccess = $state(false);
  let profileError = $state<string | null>(null);
  let isProfileSubmitting = $state(false);

  // Orders History log states
  let userOrders = $state<any[]>([]);
  let isOrdersLoading = $state(false);
  let isOrdersSlow = $state(false);
  let isOffline = $state(false);

  let copiedOrderId = $state<string | null>(null);
  let copiedTimeout: any = null;

  function handleCopyManifest(order: any, id: string) {
    if (typeof navigator === "undefined" || !navigator.clipboard) return;
    if (copiedTimeout) clearTimeout(copiedTimeout);

    const manifest = {
      orderId: order.id,
      nodeId: order.userId,
      created: order.created,
      status: order.status,
      items: order.items.map((it: any) => ({
        itemId: it.id,
        title: it.title,
        color: it.color || null,
        size: it.size || null,
        quantity: it.quantity,
        price: it.price,
        total: it.price * it.quantity,
      })),
      billing: {
        subtotal: order.total,
        shipping: 0.0,
        total: order.total,
      },
      payment: {
        method: order.paymentMethod,
        wallet: order.senderNumber,
        txnId: order.transactionId,
        verified: order.status !== "pending_verification",
      },
      shipping: {
        name: order.shippingName,
        phone: order.shippingPhone,
        address: order.shippingAddress,
      },
      securitySignature: `SHA256-${order.id.slice(0, 12).toUpperCase()}`,
    };

    navigator.clipboard
      .writeText(JSON.stringify(manifest, null, 2))
      .then(() => {
        copiedOrderId = id;
        copiedTimeout = setTimeout(() => {
          copiedOrderId = null;
        }, 2000);
      });
  }

  function handlePrintReceipt(order: any) {
    if (typeof window === "undefined") return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    let itemsHtml = "";
    order.items.forEach((item: any) => {
      itemsHtml +=
        "<tr>" +
        '<td style="padding: 10px 0; border-bottom: 1px solid #e5e5e5; font-size: 0.85rem;">' +
        "<strong>" +
        item.title +
        "</strong><br/>" +
        '<span style="font-size: 0.75rem; color: #666;">' +
        (item.color || "") +
        " " +
        (item.size || "") +
        "</span>" +
        "</td>" +
        '<td style="padding: 10px 0; border-bottom: 1px solid #e5e5e5; text-align: center; font-size: 0.85rem;">x' +
        item.quantity +
        "</td>" +
        '<td style="padding: 10px 0; border-bottom: 1px solid #e5e5e5; text-align: right; font-size: 0.85rem;">$' +
        item.price.toFixed(2) +
        "</td>" +
        '<td style="padding: 10px 0; border-bottom: 1px solid #e5e5e5; text-align: right; font-size: 0.85rem;">$' +
        (item.price * item.quantity).toFixed(2) +
        "</td>" +
        "</tr>";
    });

    let statusText = "PENDING MFS VERIFICATION";
    if (order.status === "completed") {
      statusText = "SYSTEM COMPLETED // VALIDATED";
    } else if (order.status === "dispatched") {
      statusText = "DISPATCHED IN TRANSIT";
    } else if (order.status === "paid") {
      statusText = "PAID & APPROVED";
    }

    const html =
      "<html>" +
      "<head>" +
      "<title>INVOICE - ORD#" +
      order.id.toUpperCase().slice(0, 10) +
      "</title>" +
      "<style>" +
      "body { font-family: monospace; color: #000000; background: #ffffff; padding: 40px; margin: 0; line-height: 1.5; }" +
      ".receipt-header { border-bottom: 2px dashed #000000; padding-bottom: 20px; margin-bottom: 30px; display: flex; justify-content: space-between; align-items: flex-end; }" +
      ".receipt-meta { text-align: right; font-size: 0.8rem; }" +
      ".invoice-table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }" +
      ".invoice-table th { text-align: left; border-bottom: 1px solid #000000; padding-bottom: 8px; font-size: 0.8rem; text-transform: uppercase; }" +
      ".telemetry-row { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 0.85rem; }" +
      ".stamp { border: 2px solid #000000; padding: 8px 16px; display: inline-block; font-weight: bold; text-transform: uppercase; margin-top: 30px; font-size: 0.8rem; letter-spacing: 0.1em; }" +
      "</style>" +
      "</head>" +
      "<body>" +
      '<div class="receipt-header">' +
      "<div>" +
      '<div style="font-size: 2rem; font-weight: bold; letter-spacing: 0.1em;">M MODUS</div>' +
      '<div style="font-size: 0.75rem; color: #666; margin-top: 4px;">SECURE PROCUREMENT ENGINE</div>' +
      "</div>" +
      '<div class="receipt-meta">' +
      "<strong>INVOICE NO:</strong> ORD#" +
      order.id.toUpperCase().slice(0, 10) +
      "<br/>" +
      "<strong>DATE:</strong> " +
      new Date(order.created).toLocaleDateString() +
      "<br/>" +
      "<strong>NODE ID:</strong> #" +
      (order.userId ? order.userId.slice(0, 8).toUpperCase() : "N/A") +
      "</div>" +
      "</div>" +
      '<div style="margin-bottom: 30px; font-size: 0.85rem;">' +
      "<strong>SHIP TO:</strong><br/>" +
      order.shippingName +
      "<br/>" +
      order.shippingPhone +
      "<br/>" +
      order.shippingAddress +
      "</div>" +
      '<table class="invoice-table">' +
      "<thead>" +
      "<tr>" +
      '<th style="width: 50%;">ITEM</th>' +
      '<th style="width: 10%; text-align: center;">QTY</th>' +
      '<th style="width: 20%; text-align: right;">UNIT PRICE</th>' +
      '<th style="width: 20%; text-align: right;">TOTAL</th>' +
      "</tr>" +
      "</thead>" +
      "<tbody>" +
      itemsHtml +
      "</tbody>" +
      "</table>" +
      '<div style="max-width: 320px; margin-left: auto;">' +
      '<div class="telemetry-row">' +
      "<span>SUBTOTAL:</span>" +
      "<span>$" +
      order.total.toFixed(2) +
      "</span>" +
      "</div>" +
      '<div class="telemetry-row" style="border-bottom: 1px solid #000000; padding-bottom: 8px;">' +
      "<span>DISPATCH SHIPPING:</span>" +
      "<span>$0.00</span>" +
      "</div>" +
      '<div class="telemetry-row" style="font-weight: bold; font-size: 1rem; padding-top: 8px;">' +
      "<span>TOTAL AMOUNT:</span>" +
      "<span>$" +
      order.total.toFixed(2) +
      "</span>" +
      "</div>" +
      "</div>" +
      "<div>" +
      '<div class="stamp">' +
      statusText +
      "</div>" +
      '<div style="margin-top: 10px; font-size: 0.7rem; color: #666;">' +
      "MFS Wallet Ref: " +
      order.paymentMethod.toUpperCase() +
      " — Wallet #" +
      order.senderNumber +
      "<br/>" +
      "Transaction Log ID: " +
      order.transactionId +
      "<br/>" +
      "Hash Checksum: SHA256-" +
      order.id.slice(0, 12).toUpperCase() +
      "</div>" +
      "</div>" +
      "<script>" +
      "window.onload = function() { window.print(); };" +
      "</" +
      "script>" +
      "</body>" +
      "</html>";

    printWindow.document.write(html);
    printWindow.document.close();
  }

  let pbInstance: PocketBase | null = null;

  // React to tab changes to fetch orders when "history" is selected
  $effect(() => {
    if (activeDashboardTab === "history") {
      loadUserOrders();
    }
  });

  async function loadUserOrders() {
    if (!session.currentUser) return;
    isOrdersLoading = true;
    isOrdersSlow = false;
    isOffline = typeof navigator !== "undefined" ? !navigator.onLine : false;

    // Load cached orders first for instant render/fallback
    if (typeof window !== "undefined") {
      const cached = localStorage.getItem("modus-cached-orders");
      if (cached) {
        try {
          userOrders = JSON.parse(cached);
        } catch (e) {}
      }
    }

    if (isOffline) {
      isOrdersLoading = false;
      return;
    }

    try {
      const pb = new PocketBase(session.pocketbaseUrl);
      
      // Implement a timeout of 3000ms using Promise.race
      const fetchPromise = pb.collection("orders").getFullList({
        sort: "-created",
        requestKey: null,
      });

      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Timeout")), 3000)
      );

      const records = await Promise.race([fetchPromise, timeoutPromise]);
      userOrders = records;
      if (typeof window !== "undefined") {
        localStorage.setItem("modus-cached-orders", JSON.stringify(records));
      }
      console.log("[Dashboard Standalone] Loaded orders:", userOrders.length);
    } catch (err: any) {
      console.warn("[Dashboard Standalone] Failed to fetch order logs:", err);
      if (err.message === "Timeout") {
        isOrdersSlow = true;
      }
    } finally {
      isOrdersLoading = false;
    }
  }

  function syncTabFromHash() {
    if (typeof window !== "undefined") {
      const hash = window.location.hash;
      if (hash === "#logs" || hash === "#history") {
        activeDashboardTab = "history";
      } else if (hash === "#cart") {
        activeDashboardTab = "cart";
      } else {
        activeDashboardTab = "profile";
        // Redirect empty or custom hash to #profile
        if (hash !== "#profile") {
          window.location.hash = "#profile";
        }
      }
    }
  }

  async function handleUpdateProfile(e: SubmitEvent) {
    e.preventDefault();
    if (!session.currentUser) return;
    isProfileSubmitting = true;
    profileSuccess = false;
    profileError = null;

    try {
      const pb = new PocketBase(session.pocketbaseUrl);
      const updatedUser = await pb
        .collection("users")
        .update(session.currentUser.id, {
          name: profileName,
          email: profileEmail,
        });
      session.currentUser = updatedUser;
      profileSuccess = true;
      console.log(
        "[Dashboard Standalone] Profile details updated successfully.",
      );
    } catch (err: any) {
      console.error("[Dashboard Standalone] Profile update failed:", err);
      profileError =
        err.response?.message || "Failed to update profile settings.";
    } finally {
      isProfileSubmitting = false;
    }
  }

  onMount(async () => {
    window.scrollTo({ top: 0, behavior: "instant" });

    // Validate login state
    if (!session.currentUser) {
      session.isAuthModalOpen = true;
      goto("/");
      return;
    }

    profileName = session.currentUser.name || "";
    profileEmail = session.currentUser.email || "";

    syncTabFromHash();
    window.addEventListener("hashchange", syncTabFromHash);

    // Setup real-time PocketBase subscription for order changes
    try {
      pbInstance = new PocketBase(session.pocketbaseUrl);
      await pbInstance.collection("orders").subscribe("*", (e) => {
        console.log(
          "[Dashboard Realtime] Orders collection changed:",
          e.action,
          e.record.id,
        );
        loadUserOrders();
      });
      console.log(
        "[Dashboard Realtime] Subscribed to orders collection changes successfully.",
      );
    } catch (err) {
      console.warn(
        "[Dashboard Realtime] Failed to register realtime changes:",
        err,
      );
    }
  });

  onDestroy(() => {
    if (typeof window !== "undefined") {
      window.removeEventListener("hashchange", syncTabFromHash);
    }
    if (pbInstance) {
      try {
        pbInstance.collection("orders").unsubscribe("*");
        console.log(
          "[Dashboard Realtime] Unsubscribed from orders collection.",
        );
      } catch (e) {}
    }
  });

  // Re-sync if session currentUser updates
  $effect(() => {
    if (session.currentUser) {
      profileName = session.currentUser.name || "";
      profileEmail = session.currentUser.email || "";
    }
  });
</script>

<div class="fullscreen-view-container glass fade-in">
  <!-- VIEW HEADER -->
  <div class="view-header-row border-bottom">
    <div class="header-title-group">
      <span class="status-pulse-indicator"></span>
      <div>
        <h2 class="view-title">MODUS SYSTEM DASHBOARD</h2>
        <p class="view-subtitle">PROCUREMENT LOGS & SECURITY CREDENTIALS</p>
      </div>
    </div>
    <a class="close-view-btn glass" href="/" style="text-decoration: none;">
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
        class="feather feather-arrow-left"
        ><line x1="19" y1="12" x2="5" y2="12"></line><polyline
          points="12 19 5 12 12 5"
        ></polyline></svg
      >
      <span>Back to Catalog</span>
    </a>
  </div>

  <div class="dashboard-grid-layout">
    <!-- LEFT SIDEBAR -->
    <aside class="dashboard-sidebar glass">
      <div class="sidebar-user-info border-bottom">
        <div class="sidebar-avatar">
          {#if session.currentUser}
            {session.currentUser.name
              ? session.currentUser.name
                  .split(" ")
                  .map((n: string) => n[0])
                  .join("")
                  .slice(0, 2)
              : session.currentUser.username.slice(0, 2)}
          {:else}
            M
          {/if}
        </div>
        <div class="sidebar-username-group">
          <span class="sidebar-display-name"
            >{session.currentUser?.name ||
              session.currentUser?.username ||
              "Modus Node"}</span
          >
          <span class="sidebar-node-id"
            >NODE ID: #{session.currentUser?.id
              ? session.currentUser.id.slice(0, 8).toUpperCase()
              : "000000"}</span
          >
        </div>
      </div>

      <nav class="sidebar-nav">
        <a
          href="#profile"
          class="sidebar-nav-item"
          class:active={activeDashboardTab === "profile"}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="feather feather-user"
            ><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle
              cx="12"
              cy="7"
              r="4"
            ></circle></svg
          >
          <span>Profile</span>
        </a>
        <a
          href="#logs"
          class="sidebar-nav-item"
          class:active={activeDashboardTab === "history"}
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
            class="feather feather-activity"
            ><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg
          >
          <span>Logs ({userOrders.length})</span>
        </a>
        <a
          href="#cart"
          class="sidebar-nav-item"
          class:active={activeDashboardTab === "cart"}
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
            class="feather feather-shopping-cart"
            ><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"
            ></circle><path
              d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"
            ></path></svg
          >
          <span>Cart ({cart.totalItems})</span>
        </a>
      </nav>
    </aside>

    <!-- RIGHT MAIN PANEL -->
    <div class="dashboard-main-panel">
      {#if activeDashboardTab === "history"}
        <!-- ORDER HISTORY SECTION -->
        {#if isOffline}
          <div class="telemetry-banner offline fade-in">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-wifi-off"><line x1="1" y1="1" x2="23" y2="23"></line><path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.5"></path><path d="M5 12.5a10.94 10.94 0 0 1 5.17-2.39"></path><path d="M10.71 5.05A16 16 0 0 1 22.58 9"></path><path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88"></path><path d="M8.53 16.11a6 6 0 0 1 6.95 0"></path><line x1="12" y1="20" x2="12.01" y2="20"></line></svg>
            <span>You are currently offline. Displaying cached procurement logs.</span>
            <button class="retry-btn glass" onclick={loadUserOrders}>Reconnect</button>
          </div>
        {:else if isOrdersSlow}
          <div class="telemetry-banner slow-connection fade-in">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-alert-triangle"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
            <span>The connection is taking longer than expected. Displaying cached logs.</span>
            <button class="retry-btn glass" onclick={loadUserOrders}>Retry</button>
          </div>
        {:else if isOrdersLoading && userOrders.length > 0}
          <div class="telemetry-banner loading fade-in">
            <span class="badge-spinner"></span>
            <span>Syncing database procurement logs...</span>
          </div>
        {/if}

        {#if isOrdersLoading && userOrders.length === 0}
          <div class="dashboard-loader-state fade-in">
            <span class="payment-loader-spinner large"></span>
            <p>Loading secure procurement logs...</p>
          </div>
        {:else if userOrders.length === 0}
          <div class="empty-view-state fade-in glass">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="empty-view-icon"
              ><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"
              ></polyline></svg
            >
            <p>No procurement history records logged on this node.</p>
            <a
              class="shop-action-btn glow-btn"
              href="/"
              style="text-decoration: none;">Reserve First Product</a
            >
          </div>
        {:else}
          <div class="orders-log-list">
            {#each userOrders as order (order.id)}
              <div class="order-log-card glass fade-in">
                <div class="order-card-header border-bottom">
                  <div class="header-left-col">
                    <span class="order-id"
                      >ORD#{order.id.toUpperCase().slice(0, 10)}</span
                    >
                    <span class="order-date"
                      >{new Date(order.created).toLocaleDateString()}</span
                    >
                  </div>

                  <div class="status-badge-wrapper">
                    {#if order.status === "pending_verification"}
                      <span class="status-badge pending"
                        >PENDING VERIFICATION</span
                      >
                    {:else if order.status === "paid"}
                      <span class="status-badge paid">PAID & VALIDATED</span>
                    {:else if order.status === "dispatched"}
                      <span class="status-badge dispatched"
                        >DISPATCHED IN TRANSIT</span
                      >
                    {:else if order.status === "completed"}
                      <span class="status-badge completed"
                        >SYSTEM COMPLETED</span
                      >
                    {:else}
                      <span class="status-badge cancelled">CANCELLED</span>
                    {/if}
                  </div>
                </div>

                <!-- 1. Interactive Delivery Timeline Tracker -->
                <div class="order-timeline-stepper">
                  <div class="timeline-track">
                    <div
                      class="timeline-progress"
                      style="width: {order.status === 'pending_verification'
                        ? '12.5%'
                        : order.status === 'paid'
                          ? '37.5%'
                          : order.status === 'dispatched'
                            ? '62.5%'
                            : order.status === 'completed'
                              ? '100%'
                              : '0%'}"
                    ></div>
                  </div>
                  <div class="timeline-nodes">
                    <div
                      class="timeline-node"
                      class:completed={order.status !==
                        "pending_verification" && order.status !== "cancelled"}
                      class:active={order.status === "pending_verification"}
                    >
                      <div class="node-bullet">
                        {#if order.status !== "pending_verification" && order.status !== "cancelled"}
                          ✓
                        {:else}
                          ●
                        {/if}
                      </div>
                      <span class="node-label">MFS VERIFY</span>
                    </div>
                    <div
                      class="timeline-node"
                      class:completed={order.status === "dispatched" ||
                        order.status === "completed"}
                      class:active={order.status === "paid"}
                    >
                      <div class="node-bullet">
                        {#if order.status === "dispatched" || order.status === "completed"}
                          ✓
                        {:else}
                          ●
                        {/if}
                      </div>
                      <span class="node-label">PACKAGING</span>
                    </div>
                    <div
                      class="timeline-node"
                      class:completed={order.status === "completed"}
                      class:active={order.status === "dispatched"}
                    >
                      <div class="node-bullet">
                        {#if order.status === "completed"}
                          ✓
                        {:else}
                          ●
                        {/if}
                      </div>
                      <span class="node-label">TRANSIT</span>
                    </div>
                    <div
                      class="timeline-node"
                      class:completed={order.status === "completed"}
                      class:active={order.status === "completed"}
                    >
                      <div class="node-bullet">
                        {#if order.status === "completed"}
                          ✓
                        {:else}
                          ●
                        {/if}
                      </div>
                      <span class="node-label">DELIVERED</span>
                    </div>
                  </div>
                </div>

                <div class="order-card-body">
                  <div class="order-items-column">
                    {#each order.items as item (item.id || (item.title + '-' + (item.color || '') + '-' + (item.size || '')))}
                      <div class="order-item-row">
                        <span class="item-title font-semibold"
                          >{item.title}</span
                        >
                        <div class="item-meta">
                          {#if item.color}<span class="meta-lbl"
                              >{item.color}</span
                            >{/if}
                          {#if item.size}<span class="meta-lbl"
                              >{item.size}</span
                            >{/if}
                          <span class="meta-qty">x{item.quantity}</span>
                        </div>
                        <span class="item-price-calc"
                          >${(item.price * item.quantity).toFixed(2)}</span
                        >
                      </div>
                    {/each}
                  </div>

                  <div class="order-telemetry-column border-left">
                    <div class="telemetry-line">
                      <span class="lbl">TOTAL PROCURED:</span>
                      <strong class="val font-bold"
                        >${order.total.toFixed(2)}</strong
                      >
                    </div>
                    <div class="telemetry-line">
                      <span class="lbl">PAYMENT METHOD:</span>
                      <span class="val"
                        >{order.paymentMethod.toUpperCase()} / #{order.senderNumber}</span
                      >
                    </div>
                    <div class="telemetry-line">
                      <span class="lbl">TRANSACTION ID:</span>
                      <span class="val font-mono font-bold text-xs"
                        >{order.transactionId}</span
                      >
                    </div>
                    <div class="telemetry-line address-line border-top">
                      <span class="lbl">DISPATCH ADDRESS:</span>
                      <span class="val address-text"
                        >{order.shippingName} — {order.shippingPhone} <br />
                        {order.shippingAddress}</span
                      >
                    </div>
                  </div>
                </div>

                <!-- 2. Invoice Print & JSON Copy Actions -->
                <div class="order-card-actions border-top">
                  <button
                    class="action-btn glass"
                    onclick={() => handlePrintReceipt(order)}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.5"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      class="feather feather-printer"
                      ><polyline points="6 9 6 2 18 2 18 9"></polyline><path
                        d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"
                      ></path><rect x="6" y="14" width="12" height="8"
                      ></rect></svg
                    >
                    <span>Print Invoice</span>
                  </button>
                  <button
                    class="action-btn glass"
                    onclick={() => handleCopyManifest(order, order.id)}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.5"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      class="feather feather-code"
                      ><polyline points="16 18 22 12 16 6"></polyline><polyline
                        points="8 6 2 12 8 18"
                      ></polyline></svg
                    >
                    <span
                      >{copiedOrderId === order.id
                        ? "Copied Manifest JSON!"
                        : "Copy Manifest JSON"}</span
                    >
                  </button>
                </div>
              </div>
            {/each}
          </div>
        {/if}
      {:else if activeDashboardTab === "cart"}
        <!-- EMBEDDED CART SECTION -->
        <div class="profile-editor-container fade-in">
          <div class="profile-editor-form glass">
            <h3
              class="panel-header font-bold border-bottom"
              style="margin-bottom: 20px;"
            >
              MY CART INVENTORY
            </h3>

            {#if cart.items.length === 0}
              <div
                class="empty-view-state glass"
                style="margin: 0; padding: 40px 20px; border-radius: 8px;"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="32"
                  height="32"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  class="empty-view-icon"
                  style="color: var(--text-muted); margin-bottom: 8px;"
                  ><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"
                  ></path><line x1="3" y1="6" x2="21" y2="6"></line><path
                    d="M16 10a4 4 0 0 1-8 0"
                  ></path></svg
                >
                <p
                  style="font-size: 0.82rem; margin: 0 0 12px 0; color: var(--text-secondary);"
                >
                  Your procurement cart is empty.
                </p>
                <a
                  class="shop-action-btn glow-btn"
                  href="/"
                  style="text-decoration: none; padding: 8px 18px; font-size: 0.68rem; border-radius: 4px;"
                  >Browse Catalog</a
                >
              </div>
            {:else}
              <div
                class="cart-spreadsheet-wrapper"
                style="width: 100%; overflow-x: auto; margin-bottom: 20px;"
              >
                <table
                  class="cart-spreadsheet"
                  style="width: 100%; border-collapse: collapse;"
                >
                  <thead>
                    <tr>
                      <th
                        style="font-size: 0.6rem; letter-spacing: 0.1em; padding: 10px; border-bottom: 1px solid rgba(255, 255, 255, 0.05); text-align: left;"
                        >ITEM DETAILS</th
                      >
                      <th
                        style="font-size: 0.6rem; letter-spacing: 0.1em; padding: 10px; border-bottom: 1px solid rgba(255, 255, 255, 0.05); text-align: left;"
                        >VARIANTS</th
                      >
                      <th
                        style="font-size: 0.6rem; letter-spacing: 0.1em; padding: 10px; border-bottom: 1px solid rgba(255, 255, 255, 0.05); text-align: left;"
                        >UNIT PRICE</th
                      >
                      <th
                        style="font-size: 0.6rem; letter-spacing: 0.1em; padding: 10px; border-bottom: 1px solid rgba(255, 255, 255, 0.05); text-align: left;"
                        >QTY</th
                      >
                      <th
                        style="font-size: 0.6rem; letter-spacing: 0.1em; padding: 10px; border-bottom: 1px solid rgba(255, 255, 255, 0.05); text-align: left;"
                        >TOTAL</th
                      >
                      <th
                        style="font-size: 0.6rem; padding: 10px; border-bottom: 1px solid rgba(255, 255, 255, 0.05);"
                      ></th>
                    </tr>
                  </thead>
                  <tbody>
                    {#each cart.items as item (item.product.id + '-' + (item.color || '') + '-' + (item.size || ''))}
                      <tr class="cart-row fade-in">
                        <td
                          class="item-cell"
                          style="padding: 12px 10px; border-bottom: 1px solid rgba(255, 255, 255, 0.03); vertical-align: middle;"
                        >
                          <div
                            style="display: flex; align-items: center; gap: 12px;"
                          >
                            <img
                              src={item.product.lowResImage}
                              alt={item.product.title}
                              class="spreadsheet-img"
                              style="width: 40px; height: 40px; object-fit: cover; border-radius: 4px; border: 1px solid var(--border-glass);"
                              decoding="async"
                            />
                            <div>
                              <h4
                                class="spreadsheet-title"
                                style="font-size: 0.82rem; font-weight: 600; color: #ffffff; margin: 0;"
                              >
                                {item.product.title}
                              </h4>
                              <span
                                class="spreadsheet-category"
                                style="font-size: 0.55rem; color: var(--text-muted); text-transform: uppercase; margin-top: 2px; display: inline-block;"
                                >{item.product.category}</span
                              >
                            </div>
                          </div>
                        </td>
                        <td
                          class="variant-cell"
                          style="padding: 12px 10px; border-bottom: 1px solid rgba(255, 255, 255, 0.03); vertical-align: middle;"
                        >
                          <div
                            class="variant-chips-row"
                            style="display: flex; gap: 4px; flex-wrap: wrap;"
                          >
                            {#if item.color}
                              <span
                                class="spreadsheet-variant-chip"
                                style="font-size: 0.55rem; background: rgba(255, 255, 255, 0.02); border: 1px solid var(--border-glass); padding: 1px 6px; border-radius: 3px; color: var(--text-secondary); text-transform: uppercase;"
                                >{item.color}</span
                              >
                            {/if}
                            {#if item.size}
                              <span
                                class="spreadsheet-variant-chip"
                                style="font-size: 0.55rem; background: rgba(255, 255, 255, 0.02); border: 1px solid var(--border-glass); padding: 1px 6px; border-radius: 3px; color: var(--text-secondary); text-transform: uppercase;"
                                >{item.size}</span
                              >
                            {/if}
                            {#if !item.color && !item.size}
                              <span
                                class="spreadsheet-variant-chip muted"
                                style="font-size: 0.55rem; background: rgba(255, 255, 255, 0.02); border: 1px solid var(--border-glass); padding: 1px 6px; border-radius: 3px; color: var(--text-secondary); opacity: 0.4;"
                                >N/A</span
                              >
                            {/if}
                          </div>
                        </td>
                        <td
                          class="price-cell"
                          style="padding: 12px 10px; border-bottom: 1px solid rgba(255, 255, 255, 0.03); vertical-align: middle; font-family: var(--font-heading); font-size: 0.85rem; font-weight: 700; color: #ffffff;"
                          >${item.product.price.toFixed(2)}</td
                        >
                        <td
                          class="qty-cell"
                          style="padding: 12px 10px; border-bottom: 1px solid rgba(255, 255, 255, 0.03); vertical-align: middle;"
                        >
                          <div
                            class="qty-controller glass"
                            style="display: inline-flex; align-items: center; border: 1px solid var(--border-glass); background: rgba(255, 255, 255, 0.01); border-radius: 4px; overflow: hidden;"
                          >
                            <button
                              class="qty-btn"
                              style="background: transparent; border: none; color: var(--text-secondary); width: 22px; height: 22px; font-size: 0.8rem; cursor: pointer;"
                              onclick={() =>
                                cart.updateQuantity(
                                  item.product.id,
                                  item.quantity - 1,
                                  item.color,
                                  item.size,
                                )}
                              disabled={item.quantity <= 1}>-</button
                            >
                            <span
                              class="qty-value"
                              style="font-size: 0.72rem; font-weight: 700; color: #ffffff; width: 22px; text-align: center;"
                              >{item.quantity}</span
                            >
                            <button
                              class="qty-btn"
                              style="background: transparent; border: none; color: var(--text-secondary); width: 22px; height: 22px; font-size: 0.8rem; cursor: pointer;"
                              onclick={() =>
                                cart.updateQuantity(
                                  item.product.id,
                                  item.quantity + 1,
                                  item.color,
                                  item.size,
                                )}>+</button
                            >
                          </div>
                        </td>
                        <td
                          class="total-cell"
                          style="padding: 12px 10px; border-bottom: 1px solid rgba(255, 255, 255, 0.03); vertical-align: middle; font-family: var(--font-heading); font-size: 0.85rem; font-weight: 700; color: #ffffff;"
                          >${(item.product.price * item.quantity).toFixed(
                            2,
                          )}</td
                        >
                        <td
                          class="actions-cell"
                          style="padding: 12px 10px; border-bottom: 1px solid rgba(255, 255, 255, 0.03); vertical-align: middle; text-align: right;"
                        >
                          <button
                            class="delete-row-btn"
                            style="background: transparent; border: none; color: var(--text-muted); cursor: pointer; padding: 4px; border-radius: 4px;"
                            onclick={() =>
                              cart.remove(
                                item.product.id,
                                item.color,
                                item.size,
                              )}
                            title="Remove Item"
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              width="12"
                              height="12"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              stroke-width="2.5"
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              class="feather feather-trash-2"
                              ><polyline points="3 6 5 6 21 6"></polyline><path
                                d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"
                              ></path><line x1="10" y1="11" x2="10" y2="17"
                              ></line><line x1="14" y1="11" x2="14" y2="17"
                              ></line></svg
                            >
                          </button>
                        </td>
                      </tr>
                    {/each}
                  </tbody>
                </table>
              </div>

              <div
                class="cart-billing-footer border-top"
                style="display: flex; justify-content: space-between; align-items: center; padding-top: 16px; gap: 16px; flex-wrap: wrap;"
              >
                <div
                  class="billing-summary-block"
                  style="min-width: 160px; display: flex; flex-direction: column; gap: 6px;"
                >
                  <div
                    style="display: flex; justify-content: space-between; align-items: center; font-size: 0.68rem; color: var(--text-secondary);"
                  >
                    <span>SUBTOTAL:</span>
                    <strong
                      style="font-family: var(--font-heading); color: #ffffff;"
                      >${cart.subtotal.toFixed(2)}</strong
                    >
                  </div>
                  <div
                    class="border-top"
                    style="display: flex; justify-content: space-between; align-items: center; font-size: 0.72rem; color: #ffffff; padding-top: 6px; margin-top: 2px;"
                  >
                    <strong>TOTAL:</strong>
                    <strong
                      style="font-family: var(--font-heading); font-size: 1.1rem;"
                      >${cart.subtotal.toFixed(2)}</strong
                    >
                  </div>
                </div>

                <div class="checkout-action-row">
                  <a
                    class="proceed-btn glow-btn"
                    href="/checkout"
                    style="text-decoration: none; padding: 10px 20px; font-size: 0.68rem; font-weight: 700; letter-spacing: 0.05em; border-radius: 4px; display: inline-flex; align-items: center; gap: 6px;"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.5"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      class="feather feather-shield"
                      ><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
                      ></path></svg
                    >
                    <span>CHECKOUT ORDER</span>
                  </a>
                </div>
              </div>
            {/if}
          </div>
        </div>
      {:else}
        <!-- USER PROFILE SETTINGS SECTION -->
        <div class="profile-editor-container fade-in">
          <form
            class="profile-editor-form glass"
            onsubmit={handleUpdateProfile}
          >
            <h3 class="panel-header font-bold border-bottom">
              PROFILE DATA MANAGEMENT
            </h3>

            {#if profileSuccess}
              <div class="form-success-banner fade-in">
                Profile credentials updated successfully inside system
                directories.
              </div>
            {/if}
            {#if profileError}
              <div class="form-error-banner fade-in">{profileError}</div>
            {/if}

            <div class="form-input-group">
              <label class="form-lbl" for="profile-username"
                >SYSTEM ID (USERNAME)</label
              >
              <div class="input-with-icon-wrapper">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  class="input-icon"
                  ><circle cx="12" cy="12" r="3"></circle><path
                    d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"
                  ></path></svg
                >
                <input
                  type="text"
                  id="profile-username"
                  class="checkout-form-input disabled glass"
                  value={session.currentUser?.username || ""}
                  disabled
                />
              </div>
              <span class="input-helper"
                >Username nodes are permanent and cannot be modified.</span
              >
            </div>

            <div class="form-input-group">
              <label class="form-lbl" for="profile-name"
                >ACCOUNT FULL NAME</label
              >
              <div class="input-with-icon-wrapper">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  class="input-icon"
                  ><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"
                  ></path><circle cx="12" cy="7" r="4"></circle></svg
                >
                <input
                  type="text"
                  id="profile-name"
                  class="checkout-form-input glass"
                  bind:value={profileName}
                  required
                />
              </div>
            </div>

            <div class="form-input-group">
              <label class="form-lbl" for="profile-email"
                >SECURE EMAIL ADDRESS</label
              >
              <div class="input-with-icon-wrapper">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  class="input-icon"
                  ><path
                    d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"
                  ></path><polyline points="22,6 12,13 2,6"></polyline></svg
                >
                <input
                  type="email"
                  id="profile-email"
                  class="checkout-form-input glass"
                  bind:value={profileEmail}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              class="submit-profile-btn glow-btn"
              disabled={isProfileSubmitting}
            >
              {#if isProfileSubmitting}
                <span class="payment-loader-spinner"></span>
                <span>UPLOADING CREDENTIALS...</span>
              {:else}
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
                  class="feather feather-save"
                  ><path
                    d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"
                  ></path><polyline points="17 21 17 13 7 13 7 21"
                  ></polyline><polyline points="7 3 7 8 15 8"></polyline></svg
                >
                <span>SAVE PROFILE SETTINGS</span>
              {/if}
            </button>
          </form>
        </div>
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
    background: rgba(10, 10, 10, 0.6) !important;
    border: 1px solid var(--border-glass) !important;
    border-radius: 16px;
    box-shadow: 0 30px 70px rgba(0, 0, 0, 0.7);
    text-align: left;
    display: flex;
    flex-direction: column;
    gap: 28px;
    box-sizing: border-box;
    backdrop-filter: blur(25px);
    -webkit-backdrop-filter: blur(25px);
  }

  .view-header-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-bottom: 20px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.05);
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

  /* Grid Layout for Sidebar + Main Content */
  .dashboard-grid-layout {
    display: flex;
    gap: 40px;
    width: 100%;
    align-items: flex-start;
  }

  /* Sidebar Design */
  .dashboard-sidebar {
    width: 280px;
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding: 32px 24px;
    border: 1px solid rgba(255, 255, 255, 0.04) !important;
    border-radius: 12px;
    height: fit-content;
    flex-shrink: 0;
    box-sizing: border-box;
    background: rgba(20, 20, 20, 0.3) !important;
  }

  .sidebar-user-info {
    text-align: center;
    padding-bottom: 24px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  }

  .sidebar-avatar {
    width: 64px;
    height: 64px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.25rem;
    font-weight: 700;
    color: #ffffff;
    border: 1px solid rgba(255, 255, 255, 0.1);
    background: rgba(255, 255, 255, 0.03);
    margin: 0 auto 16px auto;
    text-transform: uppercase;
    box-shadow: 0 0 20px rgba(255, 255, 255, 0.05);
  }

  .sidebar-username-group {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .sidebar-display-name {
    font-size: 0.95rem;
    font-weight: 700;
    color: #ffffff;
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    letter-spacing: 0.02em;
  }

  .sidebar-node-id {
    font-size: 0.58rem;
    color: var(--text-muted);
    font-weight: 700;
    letter-spacing: 0.08em;
    display: block;
  }

  .sidebar-nav {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .sidebar-nav-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 18px;
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: var(--text-secondary);
    background: transparent;
    border: 1px solid transparent;
    border-radius: 8px;
    cursor: pointer;
    text-align: left;
    transition:
      background-color 0.2s ease,
      color 0.2s ease,
      border-color 0.2s ease;
    width: 100%;
    box-sizing: border-box;
    text-transform: uppercase;
    position: relative;
    text-decoration: none;
  }

  /* Telemetry warning banners for slow/offline states */
  .telemetry-banner {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 16px;
    margin-bottom: 20px;
    border-radius: 8px;
    font-size: 0.72rem;
    font-weight: 600;
    letter-spacing: 0.03em;
    border: 1px solid var(--border-glass);
    box-sizing: border-box;
    width: 100%;
  }
  .telemetry-banner.offline {
    background: rgba(220, 53, 69, 0.05);
    border-color: rgba(220, 53, 69, 0.2);
    color: #ff8888;
  }
  .telemetry-banner.slow-connection {
    background: rgba(255, 193, 7, 0.05);
    border-color: rgba(255, 193, 7, 0.2);
    color: #ffcc00;
  }
  .telemetry-banner.loading {
    background: rgba(255, 255, 255, 0.02);
    border-color: var(--border-glass);
    color: var(--text-secondary);
  }
  .telemetry-banner .retry-btn {
    margin-left: auto;
    padding: 4px 10px;
    font-size: 0.65rem;
    font-weight: 700;
    text-transform: uppercase;
    border-radius: 4px;
    cursor: pointer;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid var(--border-glass);
    color: var(--text-primary);
    transition: var(--transition-fast);
  }
  .telemetry-banner .retry-btn:hover {
    background: rgba(255, 255, 255, 0.1);
    color: #ffffff;
  }
  .badge-spinner {
    width: 12px;
    height: 12px;
    border: 2px solid rgba(255, 255, 255, 0.15);
    border-top-color: var(--text-primary);
    border-radius: 50%;
    animation: badge-spin 0.8s linear infinite;
  }
  @keyframes badge-spin {
    to {
      transform: rotate(360deg);
    }
  }

  .sidebar-nav-item::before {
    content: "";
    position: absolute;
    background-color: #ffffff;
    opacity: 0;
    transition:
      opacity 0.2s ease,
      transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  }

  /* Desktop: Left vertical accent line */
  @media (min-width: 851px) {
    .sidebar-nav-item::before {
      left: 0;
      top: 15%;
      height: 70%;
      width: 3px;
      transform: scaleY(0.3);
      border-radius: 0 2px 2px 0;
    }
    .sidebar-nav-item.active::before {
      opacity: 1;
      transform: scaleY(1);
    }
  }

  /* Tablet/Mobile: Bottom horizontal line */
  @media (max-width: 850px) {
    .sidebar-nav-item::before {
      left: 15%;
      bottom: 0;
      width: 70%;
      height: 2px;
      transform: scaleX(0.3);
      border-radius: 2px 2px 0 0;
    }
    .sidebar-nav-item.active::before {
      opacity: 1;
      transform: scaleX(1);
    }
  }

  .sidebar-nav-item svg {
    flex-shrink: 0;
    color: var(--text-muted);
    transition: color 0.2s ease;
  }

  .sidebar-nav-item:hover {
    color: #ffffff;
    background: rgba(255, 255, 255, 0.02);
  }

  .sidebar-nav-item:hover svg {
    color: #ffffff;
  }

  .sidebar-nav-item.active {
    color: #ffffff;
    background: rgba(255, 255, 255, 0.04);
    border-color: rgba(255, 255, 255, 0.05);
  }

  .sidebar-nav-item.active svg {
    color: #ffffff;
  }

  /* Main panel */
  .dashboard-main-panel {
    flex: 1;
    min-width: 0;
  }

  .dashboard-loader-state {
    padding: 80px 24px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    color: var(--text-secondary);
  }

  .dashboard-loader-state p {
    font-size: 0.8rem;
    letter-spacing: 0.02em;
  }

  /* Orders Log Logged Lists */
  .orders-log-list {
    display: flex;
    flex-direction: column;
    gap: 20px;
    width: 100%;
  }

  .order-log-card {
    border: 1px solid rgba(255, 255, 255, 0.04) !important;
    border-radius: 12px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: rgba(20, 20, 20, 0.2) !important;
    transition: var(--transition-fast);
  }

  .order-log-card:hover {
    border-color: rgba(255, 255, 255, 0.08) !important;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.4);
  }

  .order-card-header {
    background: rgba(255, 255, 255, 0.01);
    padding: 18px 24px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
  }

  .header-left-col {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .order-id {
    font-family: var(--font-heading);
    font-size: 0.8rem;
    font-weight: 700;
    color: #ffffff;
    letter-spacing: 0.08em;
  }

  .order-date {
    font-size: 0.68rem;
    color: var(--text-muted);
    font-weight: 600;
  }

  .status-badge-wrapper {
    display: flex;
  }

  .status-badge {
    font-size: 0.58rem;
    font-weight: 800;
    letter-spacing: 0.05em;
    padding: 4px 10px;
    border-radius: 4px;
    text-transform: uppercase;
  }

  .status-badge.pending {
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.15);
    color: #ffffff;
  }

  .status-badge.paid {
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.3);
    color: #ffffff;
  }

  .status-badge.dispatched {
    background: rgba(128, 128, 128, 0.1);
    border: 1px solid var(--border-glass);
    color: #ffffff;
    animation: flash 1.5s infinite alternate;
  }

  .status-badge.completed {
    background: #ffffff;
    color: #000000;
    font-weight: 900;
  }

  .status-badge.cancelled {
    background: rgba(255, 85, 85, 0.05);
    border: 1px solid rgba(255, 85, 85, 0.2);
    color: #ff5555;
  }

  .order-card-body {
    display: flex;
    flex-wrap: wrap;
    width: 100%;
  }

  .order-items-column {
    flex: 1.2;
    min-width: 280px;
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .order-item-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    font-size: 0.8rem;
    color: var(--text-secondary);
  }

  .item-title {
    color: #ffffff;
    font-size: 0.85rem;
    flex-grow: 1;
    text-align: left;
  }

  .item-meta {
    display: flex;
    gap: 4px;
    align-items: center;
  }

  .meta-lbl {
    font-size: 0.58rem;
    font-weight: 700;
    color: var(--text-muted);
    border: 1px solid rgba(255, 255, 255, 0.08);
    padding: 1px 4px;
    border-radius: 3px;
    text-transform: uppercase;
  }

  .meta-qty {
    font-size: 0.7rem;
    font-weight: 700;
    color: var(--text-muted);
    margin-left: 4px;
  }

  .item-price-calc {
    font-family: var(--font-heading);
    font-size: 0.85rem;
    font-weight: 700;
    color: #ffffff;
    min-width: 60px;
    text-align: right;
  }

  .order-telemetry-column {
    flex: 1;
    min-width: 280px;
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    background: rgba(255, 255, 255, 0.005);
  }

  .order-telemetry-column.border-left {
    border-left: 1px solid rgba(255, 255, 255, 0.03);
  }

  .telemetry-line {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 0.72rem;
    color: var(--text-secondary);
  }

  .telemetry-line .val {
    color: #ffffff;
  }

  .telemetry-line.address-line {
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    padding-top: 10px;
    margin-top: 4px;
  }

  .address-text {
    font-size: 0.68rem;
    color: var(--text-muted) !important;
    line-height: 1.4;
    text-align: left;
  }

  /* Profile Form Container */
  .profile-editor-container {
    width: 100%;
    margin: 0;
  }

  .profile-editor-form {
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding: 32px;
    border: 1px solid rgba(255, 255, 255, 0.04) !important;
    border-radius: 12px;
    box-sizing: border-box;
    width: 100%;
    background: rgba(20, 20, 20, 0.2) !important;
  }

  .panel-header {
    font-size: 0.88rem;
    letter-spacing: 0.08em;
    color: #ffffff;
    margin: 0;
    text-transform: uppercase;
    text-align: left;
    padding-bottom: 16px;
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

  /* Inline Icons inside Input Fields */
  .input-with-icon-wrapper {
    position: relative;
    display: flex;
    align-items: center;
    width: 100%;
  }

  .input-icon {
    position: absolute;
    left: 14px;
    color: var(--text-muted);
    pointer-events: none;
    transition: var(--transition-fast);
  }

  .checkout-form-input {
    width: 100%;
    padding: 14px 16px 14px 40px !important; /* Extra left padding for inline icon! */
    background: rgba(255, 255, 255, 0.01) !important;
    border: 1px solid rgba(255, 255, 255, 0.06) !important;
    color: #ffffff !important;
    font-size: 0.85rem;
    font-family: var(--font-body);
    border-radius: 8px;
    outline: none;
    transition: var(--transition-fast);
    box-sizing: border-box;
  }

  .checkout-form-input:focus {
    border-color: rgba(255, 255, 255, 0.4) !important;
    background: rgba(255, 255, 255, 0.03) !important;
    box-shadow: 0 0 15px rgba(255, 255, 255, 0.05);
  }

  .input-with-icon-wrapper:focus-within .input-icon {
    color: #ffffff;
  }

  .checkout-form-input.disabled {
    opacity: 0.35;
    cursor: not-allowed;
    background: rgba(255, 255, 255, 0.005) !important;
    border-color: rgba(255, 255, 255, 0.02) !important;
  }

  .input-helper {
    font-size: 0.58rem;
    color: var(--text-muted);
    margin-top: 6px;
    display: block;
    text-align: left;
    letter-spacing: 0.02em;
  }

  .form-error-banner {
    padding: 12px 16px;
    font-size: 0.75rem;
    font-weight: 600;
    background: rgba(255, 85, 85, 0.06);
    border: 1px solid rgba(255, 85, 85, 0.15);
    color: #ff8888;
    border-radius: 8px;
    text-align: center;
  }

  .form-success-banner {
    padding: 12px 16px;
    font-size: 0.75rem;
    font-weight: 600;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.12);
    color: #ffffff;
    border-radius: 8px;
    text-align: center;
  }

  .submit-profile-btn {
    width: 100%;
    padding: 14px;
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    margin-top: 8px;
    cursor: pointer;
    border-radius: 8px;
    transition: var(--transition-fast);
  }

  .submit-profile-btn:hover:not(:disabled) {
    box-shadow: 0 0 15px rgba(255, 255, 255, 0.2);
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

  .payment-loader-spinner.large {
    width: 24px;
    height: 24px;
    border-width: 3px;
    margin-right: 0;
    margin-bottom: 12px;
  }

  .empty-view-state {
    padding: 60px 24px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
    color: var(--text-secondary);
    border: 1px solid rgba(255, 255, 255, 0.04);
    border-radius: 12px;
  }

  .empty-view-icon {
    color: var(--text-muted);
    margin-bottom: 4px;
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

  /* Narrow Layout Adjustments: sidebar collapses into a compact top-nav header */
  @media (max-width: 850px) {
    .dashboard-grid-layout {
      flex-direction: column;
      gap: 24px;
      align-items: stretch;
    }
    .dashboard-sidebar {
      width: 100%;
      padding: 20px;
      flex-direction: row;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .sidebar-user-info {
      border-bottom: none;
      padding-bottom: 0;
      display: flex;
      align-items: center;
      gap: 12px;
      text-align: left;
    }
    .sidebar-avatar {
      margin: 0;
      width: 44px;
      height: 44px;
      font-size: 1rem;
    }
    .sidebar-nav {
      flex-direction: row;
      gap: 8px;
    }
    .sidebar-nav-item {
      padding: 10px 14px;
      width: auto;
      border-radius: 6px;
    }
    .profile-editor-container {
      max-width: 100%;
    }
  }

  @media (max-width: 768px) {
    .order-telemetry-column.border-left {
      border-left: none;
      border-top: 1px solid rgba(255, 255, 255, 0.03);
    }
  }

  @media (max-width: 650px) {
    .dashboard-sidebar {
      flex-direction: column;
      align-items: stretch;
      gap: 16px;
    }
    .sidebar-user-info {
      justify-content: center;
    }
    .sidebar-nav {
      flex-direction: row;
      justify-content: stretch;
    }
    .sidebar-nav-item {
      flex: 1;
      justify-content: center;
      font-size: 0.58rem;
      padding: 10px 6px;
      gap: 6px;
      white-space: nowrap;
    }
  }

  @media (max-width: 600px) {
    .fullscreen-view-container {
      padding: 20px 16px;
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

  /* Interactive Timeline Stepper Style */
  .order-timeline-stepper {
    background: rgba(255, 255, 255, 0.01);
    border-bottom: 1px solid rgba(255, 255, 255, 0.03);
    padding: 16px 24px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    position: relative;
    box-sizing: border-box;
    width: 100%;
  }

  .timeline-track {
    position: absolute;
    top: 28px;
    left: 48px;
    right: 48px;
    height: 2px;
    background: rgba(255, 255, 255, 0.05);
    z-index: 1;
  }

  .timeline-progress {
    height: 100%;
    background: #ffffff;
    box-shadow: 0 0 8px rgba(255, 255, 255, 0.5);
    transition: width 0.5s ease-in-out;
  }

  .timeline-nodes {
    display: flex;
    justify-content: space-between;
    align-items: center;
    position: relative;
    z-index: 2;
    width: 100%;
  }

  .timeline-node {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    width: 80px;
    text-align: center;
  }

  .node-bullet {
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: #121212;
    border: 1px solid rgba(255, 255, 255, 0.15);
    color: var(--text-muted);
    font-size: 0.6rem;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.3s ease;
  }

  .node-label {
    font-size: 0.52rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    color: var(--text-muted);
    transition: all 0.3s ease;
    text-transform: uppercase;
  }

  .timeline-node.completed .node-bullet {
    background: #ffffff;
    border-color: #ffffff;
    color: #000000;
    box-shadow: 0 0 10px rgba(255, 255, 255, 0.3);
  }

  .timeline-node.completed .node-label {
    color: #ffffff;
  }

  .timeline-node.active .node-bullet {
    background: #121212;
    border-color: #ffffff;
    color: #ffffff;
    box-shadow: 0 0 10px rgba(255, 255, 255, 0.4);
    animation: flash-border 1.5s infinite alternate;
  }

  .timeline-node.active .node-label {
    color: #ffffff;
  }

  @keyframes flash-border {
    0% {
      border-color: rgba(255, 255, 255, 0.2);
    }
    100% {
      border-color: #ffffff;
    }
  }

  /* Actions Bar Style */
  .order-card-actions {
    background: rgba(255, 255, 255, 0.01);
    padding: 12px 24px;
    display: flex;
    justify-content: flex-end;
    gap: 12px;
  }

  .action-btn {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 14px;
    font-size: 0.65rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    color: var(--text-secondary);
    background: rgba(255, 255, 255, 0.01);
    border: 1px solid var(--border-glass);
    border-radius: 6px;
    cursor: pointer;
    transition: var(--transition-fast);
  }

  .action-btn:hover {
    color: #ffffff;
    border-color: #ffffff;
    background: rgba(255, 255, 255, 0.04);
  }

  .action-btn svg {
    color: var(--text-muted);
    transition: var(--transition-fast);
  }

  .action-btn:hover svg {
    color: #ffffff;
  }
</style>
