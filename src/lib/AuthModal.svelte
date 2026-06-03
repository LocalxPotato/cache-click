<script lang="ts">
  import PocketBase from "pocketbase";

  // Svelte 5 Runes for component props
  let {
    isOpen = $bindable(false),
    pocketbaseUrl = "http://127.0.0.1:8090",
    onClose = () => {},
    onSuccess = (user: any) => {}
  } = $props<{
    isOpen: boolean;
    pocketbaseUrl?: string;
    onClose: () => void;
    onSuccess: (user: any) => void;
  }>();

  // Local state
  let authMode = $state<"login" | "register">("login");
  let email = $state("");
  let username = $state("");
  let name = $state("");
  let password = $state("");
  let passwordConfirm = $state("");
  let errorMsg = $state<string | null>(null);
  let isLoading = $state(false);

  function resetForm() {
    email = "";
    username = "";
    name = "";
    password = "";
    passwordConfirm = "";
    errorMsg = null;
    isLoading = false;
  }

  // Close on ESC
  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape" && isOpen) {
      onClose();
    }
  }

  async function handleAuth(e: Event) {
    e.preventDefault();
    errorMsg = null;
    isLoading = true;

    const pb = new PocketBase(pocketbaseUrl);

    try {
      if (authMode === "login") {
        // Authenticate user
        const authData = await pb.collection("users").authWithPassword(
          email.includes("@") ? email : email, // username or email
          password
        );
        
        onSuccess(authData.record);
        onClose();
        resetForm();
      } else {
        // Register user
        if (password !== passwordConfirm) {
          throw new Error("Passwords do not match");
        }
        if (password.length < 8) {
          throw new Error("Password must be at least 8 characters");
        }

        // Create new user record
        await pb.collection("users").create({
          email,
          username: username.toLowerCase().replace(/\s+/g, ""),
          name,
          password,
          passwordConfirm,
          emailVisibility: true
        });

        // Auto login on success
        const authData = await pb.collection("users").authWithPassword(email, password);
        onSuccess(authData.record);
        onClose();
        resetForm();
      }
    } catch (err: any) {
      console.error("[Auth Engine] Failed", err);
      errorMsg = err.message || "Authentication failed. Please verify credentials.";
    } finally {
      isLoading = false;
    }
  }
</script>

<svelte:window onkeydown={handleKeyDown} />

{#if isOpen}
  <div 
    class="auth-backdrop fade-in" 
    onclick={onClose}
    role="button"
    tabindex="0"
    onkeydown={(e) => e.key === "Escape" && onClose()}
  >
    <div 
      class="auth-card glass scale-in" 
      onclick={(e) => e.stopPropagation()}
      role="button"
      tabindex="-1"
      onkeydown={() => {}}
    >
      <button class="close-btn" onclick={onClose} aria-label="Close Authentication">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-x"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
      </button>

      <div class="auth-header">
        <span class="auth-pulse"></span>
        <h2>{authMode === "login" ? "USER SIGN IN" : "CREATE ACCOUNT"}</h2>
        <p class="auth-subtitle">MODUS MONOCHROMATIC NETWORK</p>
      </div>

      {#if errorMsg}
        <div class="error-banner fade-in">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-alert-triangle"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
          <span>{errorMsg}</span>
        </div>
      {/if}

      <form onsubmit={handleAuth} class="auth-form">
        {#if authMode === "register"}
          <div class="input-group">
            <label for="reg-name">Full Name</label>
            <input 
              type="text" 
              id="reg-name" 
              class="glass-input" 
              bind:value={name} 
              placeholder="e.g. Marcus V." 
              required
            />
          </div>
          <div class="input-group">
            <label for="reg-username">Username</label>
            <input 
              type="text" 
              id="reg-username" 
              class="glass-input" 
              bind:value={username} 
              placeholder="e.g. marcusv" 
              required
            />
          </div>
        {/if}

        <div class="input-group">
          <label for="auth-email">Email or Username</label>
          <input 
            type="text" 
            id="auth-email" 
            class="glass-input" 
            bind:value={email} 
            placeholder={authMode === "login" ? "Email or Username" : "email@domain.local"} 
            required
          />
        </div>

        <div class="input-group">
          <label for="auth-password">Password</label>
          <input 
            type="password" 
            id="auth-password" 
            class="glass-input" 
            bind:value={password} 
            placeholder="••••••••" 
            required
          />
        </div>

        {#if authMode === "register"}
          <div class="input-group">
            <label for="reg-confirm">Confirm Password</label>
            <input 
              type="password" 
              id="reg-confirm" 
              class="glass-input" 
              bind:value={passwordConfirm} 
              placeholder="••••••••" 
              required
            />
          </div>
        {/if}

        <button type="submit" class="auth-btn glow-btn" disabled={isLoading}>
          {#if isLoading}
            <span class="auth-spinner"></span>
            <span>PROCESSING...</span>
          {:else}
            <span>{authMode === "login" ? "AUTHENTICATE" : "REGISTER ACCOUNT"}</span>
          {/if}
        </button>
      </form>

      <div class="auth-footer">
        {#if authMode === "login"}
          <span>New user?</span>
          <button class="toggle-mode-btn" onclick={() => { authMode = "register"; errorMsg = null; }}>Create Account</button>
        {:else}
          <span>Have an account?</span>
          <button class="toggle-mode-btn" onclick={() => { authMode = "login"; errorMsg = null; }}>Sign In</button>
        {/if}
      </div>
    </div>
  </div>
{/if}

<style>
  .auth-backdrop {
    position: fixed;
    inset: 0;
    z-index: 20000;
    background: rgba(0, 0, 0, 0.85);
    backdrop-filter: blur(15px);
    -webkit-backdrop-filter: blur(15px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    cursor: zoom-out;
  }

  .auth-card {
    position: relative;
    background: rgba(10, 10, 10, 0.9) !important;
    border: 1px solid rgba(255, 255, 255, 0.08) !important;
    border-radius: 12px;
    padding: 32px;
    width: 100%;
    max-width: 360px;
    box-shadow: 0 30px 70px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.05);
    display: flex;
    flex-direction: column;
    gap: 20px;
    cursor: default;
  }

  .close-btn {
    position: absolute;
    top: 18px;
    right: 18px;
    background: rgba(255, 255, 255, 0.02);
    border: 1px solid rgba(255, 255, 255, 0.08);
    color: var(--text-muted);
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
    background: #ffffff;
    color: #000000;
    transform: rotate(90deg);
  }

  .close-btn svg {
    width: 14px;
    height: 14px;
  }

  .auth-header {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
    text-align: left;
    margin-top: 10px;
  }

  .auth-pulse {
    width: 6px;
    height: 6px;
    background: #ffffff;
    border-radius: 50%;
    box-shadow: 0 0 8px #ffffff;
    animation: flash 1s infinite alternate;
  }

  .auth-header h2 {
    font-size: 1.1rem;
    font-weight: 700;
    color: #ffffff;
    letter-spacing: 0.08em;
    margin: 4px 0 0 0;
  }

  .auth-subtitle {
    font-size: 0.58rem;
    font-weight: 700;
    color: var(--text-muted);
    letter-spacing: 0.15em;
    margin: 0;
  }

  .error-banner {
    background: rgba(255, 0, 0, 0.05);
    border: 1px solid rgba(255, 0, 0, 0.15);
    border-radius: 8px;
    padding: 10px 12px;
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.72rem;
    color: #ff5555;
    text-align: left;
  }

  .error-banner svg {
    flex-shrink: 0;
  }

  .auth-form {
    display: flex;
    flex-direction: column;
    gap: 14px;
    text-align: left;
  }

  .input-group {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .input-group label {
    font-size: 0.6rem;
    font-weight: 700;
    color: var(--text-muted);
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .glass-input {
    background: rgba(128, 128, 128, 0.02);
    border: 1px solid var(--border-glass);
    color: #ffffff;
    padding: 10px 14px;
    font-size: 0.82rem;
    border-radius: 8px;
    outline: none;
    transition: var(--transition-fast);
    font-family: var(--font-body);
    width: 100%;
    box-sizing: border-box;
  }

  .glass-input:focus {
    border-color: #ffffff;
    background: rgba(255, 255, 255, 0.02);
  }

  .auth-btn {
    width: 100%;
    padding: 14px;
    font-size: 0.78rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    margin-top: 10px;
    justify-content: center;
  }

  .auth-spinner {
    width: 12px;
    height: 12px;
    border: 2px solid rgba(255, 255, 255, 0.1);
    border-top-color: #ffffff;
    border-radius: 50%;
    display: inline-block;
    animation: spin 0.8s infinite linear;
    margin-right: 8px;
  }

  .auth-footer {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    font-size: 0.72rem;
    color: var(--text-muted);
    border-top: 1px solid rgba(255, 255, 255, 0.05);
    padding-top: 18px;
  }

  .toggle-mode-btn {
    background: transparent;
    border: none;
    color: #ffffff;
    font-weight: 700;
    cursor: pointer;
    font-size: 0.72rem;
    padding: 0;
    transition: var(--transition-fast);
  }

  .toggle-mode-btn:hover {
    text-decoration: underline;
  }

  /* Keyframe animations */
  .scale-in {
    animation: scaleIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
  }

  @keyframes scaleIn {
    from { transform: scale(0.95); opacity: 0; }
    to { transform: scale(1); opacity: 1; }
  }

  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
</style>
