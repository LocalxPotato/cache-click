<script lang="ts">
  // Svelte 5 Runes for component props
  let {
    networkSpeed = $bindable("instant"),
    imageDelay = $bindable(0),
    descriptionDelay = $bindable(0),
    bandwidthSaved = $bindable(0),
    cacheHitRate = $bindable(100),
    activeConnections = $bindable(0),
    avgResponseTime = $bindable(0),
    pocketbaseUrl = $bindable("http://127.0.0.1:8090"),
    isPbLive = false,
    backgroundActivityLog = "Idle",
    totalSessionKbDownloaded = 0,
    onTriggerReconnect = () => {}
  } = $props<{
    networkSpeed: string;
    imageDelay: number;
    descriptionDelay: number;
    bandwidthSaved: number;
    cacheHitRate: number;
    activeConnections: number;
    avgResponseTime: number;
    pocketbaseUrl: string;
    isPbLive: boolean;
    backgroundActivityLog: string;
    totalSessionKbDownloaded: number;
    onTriggerReconnect: () => void;
  }>();

  // Start HUD collapsed as a sleek, small circular button by default!
  let isCollapsed = $state(true);

  // Speed profiles
  function applyProfile(profile: string) {
    networkSpeed = profile;
    if (profile === "instant") {
      imageDelay = 0;
      descriptionDelay = 0;
    } else if (profile === "good3g") {
      imageDelay = 1200;
      descriptionDelay = 800;
    } else if (profile === "slow3g") {
      imageDelay = 3500;
      descriptionDelay = 2200;
    }
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
<div 
  class="hud-container glass {isCollapsed ? 'collapsed' : 'expanded'} will-change-transform"
  onclick={() => { if (isCollapsed) isCollapsed = false; }}
  role="button"
  tabindex="0"
  onkeydown={(e) => { if (isCollapsed && e.key === 'Enter') isCollapsed = false; }}
>
  {#if isCollapsed}
    <!-- COLLAPSED TRIGGER STATE: Sleek circular developer button with pulse feedback -->
    <div class="hud-trigger-circle" title="Open Performance Engine Dashboard">
      <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-cpu"><rect x="4" y="4" width="16" height="16" rx="2" ry="2"></rect><rect x="9" y="9" width="6" height="6"></rect><line x1="9" y1="1" x2="9" y2="4"></line><line x1="15" y1="1" x2="15" y2="4"></line><line x1="9" y1="20" x2="9" y2="23"></line><line x1="15" y1="20" x2="15" y2="23"></line><line x1="20" y1="9" x2="23" y2="9"></line><line x1="20" y1="15" x2="23" y2="15"></line><line x1="1" y1="9" x2="4" y2="9"></line><line x1="1" y1="15" x2="4" y2="15"></line></svg>
      {#if backgroundActivityLog !== 'Idle' || activeConnections > 0}
        <span class="hud-alert-dot animate-pulse"></span>
      {/if}
    </div>
  {:else}
    <!-- EXPANDED DASHBOARD STATE -->
    <!-- HUD Header -->
    <div 
      class="hud-header" 
      onclick={(e) => { e.stopPropagation(); isCollapsed = true; }} 
      role="button" 
      tabindex="0" 
      onkeydown={(e) => e.key === 'Enter' && (isCollapsed = true)}
    >
      <div class="header-left">
        <span class="hud-dot animate-pulse"></span>
        <h3>PERFORMANCE ENGINE</h3>
      </div>
      <button class="collapse-btn" title="Collapse Dashboard">
        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-x"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
      </button>
    </div>

    <div class="hud-body fade-in">
      <!-- Section: Presets -->
      <div class="hud-section">
        <span class="hud-label">NETWORK PROFILE</span>
        <div class="profile-grid">
          <button 
            class="profile-btn {networkSpeed === 'instant' ? 'active' : ''}" 
            onclick={() => applyProfile("instant")}
          >
            Instant (Cached)
          </button>
          <button 
            class="profile-btn {networkSpeed === 'good3g' ? 'active' : ''}" 
            onclick={() => applyProfile("good3g")}
          >
            Good 3G
          </button>
          <button 
            class="profile-btn {networkSpeed === 'slow3g' ? 'active' : ''}" 
            onclick={() => applyProfile("slow3g")}
          >
            Slow 3G
          </button>
        </div>
      </div>

      <!-- Section: Throttling Fine Tuning -->
      <div class="hud-section">
        <span class="hud-label">FINE-TUNE LATENCY</span>
        <div class="slider-group">
          <div class="slider-row">
            <span>Description Fetch:</span>
            <span class="value-highlight">{descriptionDelay}ms</span>
          </div>
          <input 
            type="range" 
            min="0" 
            max="5000" 
            step="100" 
            bind:value={descriptionDelay}
            oninput={() => networkSpeed = "custom"}
          />
        </div>
        <div class="slider-group">
          <div class="slider-row">
            <span>High-Res Download:</span>
            <span class="value-highlight">{imageDelay}ms</span>
          </div>
          <input 
            type="range" 
            min="0" 
            max="8000" 
            step="100" 
            bind:value={imageDelay}
            oninput={() => networkSpeed = "custom"}
          />
        </div>
      </div>

      <!-- Section: Database Connection Config -->
      <div class="hud-section">
        <span class="hud-label">DATABASE CONFIG</span>
        <div class="db-config-group">
          <input 
            type="text" 
            class="db-input glass" 
            bind:value={pocketbaseUrl} 
            placeholder="PocketBase URL" 
            onchange={onTriggerReconnect}
          />
          <span class="db-status-badge {isPbLive ? 'live' : 'mock'}">
            {isPbLive ? "POCKETBASE LIVE" : "LOCAL MOCK MODE"}
          </span>
        </div>
      </div>

      <!-- Section: Background Task Telemetry -->
      <div class="hud-section">
        <span class="hud-label">BACKGROUND TRANSFERS</span>
        <div class="bg-telemetry-box glass">
          <div class="bg-telemetry-row">
            <span>Session Downloaded:</span>
            <span class="value-highlight">{totalSessionKbDownloaded.toFixed(1)} KB</span>
          </div>
          <div class="bg-log-box">
            <span class="log-indicator {backgroundActivityLog !== 'Idle' ? 'active' : ''}"></span>
            <span class="log-text" title={backgroundActivityLog}>{backgroundActivityLog}</span>
          </div>
        </div>
      </div>

      <!-- Section: Diagnostics Telemetry -->
      <div class="hud-section telemetry">
        <span class="hud-label">TELEMETRY DIAGNOSTICS</span>
        <div class="metric-grid">
          <div class="metric-card">
            <span class="metric-val">{cacheHitRate}%</span>
            <span class="metric-lbl">CACHE HIT RATE</span>
          </div>
          <div class="metric-card">
            <span class="metric-val text-emerald">{bandwidthSaved.toFixed(1)} KB</span>
            <span class="metric-lbl">BANDWIDTH SAVED</span>
          </div>
          <div class="metric-card">
            <span class="metric-val">{activeConnections}</span>
            <span class="metric-lbl">ACTIVE REQS</span>
          </div>
          <div class="metric-card">
            <span class="metric-val">{avgResponseTime}ms</span>
            <span class="metric-lbl">AVG LATENCY</span>
          </div>
        </div>
      </div>
      
      <div class="hud-footer">
        <span class="status-indicator">●</span> Pre-cached 360p WebP Active
      </div>
    </div>
  {/if}
</div>

<style>
  .hud-container {
    position: fixed;
    bottom: 24px;
    right: 24px;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    z-index: 10000;
    overflow: hidden;
    transition: width 0.3s cubic-bezier(0.25, 0.8, 0.25, 1), height 0.3s cubic-bezier(0.25, 0.8, 0.25, 1), border-radius 0.3s cubic-bezier(0.25, 0.8, 0.25, 1), background-color 0.3s ease, box-shadow 0.3s ease;
    border: 1px solid var(--border-glass);
    background: rgba(10, 10, 10, 0.8) !important;
    backdrop-filter: blur(15px);
    -webkit-backdrop-filter: blur(15px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    cursor: pointer;
    box-shadow: var(--shadow-neon);
  }

  .hud-container:hover {
    background: rgba(20, 20, 20, 0.95) !important;
    border-color: rgba(255, 255, 255, 0.3);
    box-shadow: 0 0 15px rgba(255, 255, 255, 0.15);
  }

  /* Expanded State */
  .hud-container.expanded {
    width: 320px;
    height: auto;
    border-radius: 12px;
    cursor: default;
    background: var(--bg-card) !important;
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    display: block;
    padding: 0;
    box-shadow: var(--shadow-neon);
  }

  .hud-container.expanded:hover {
    background: var(--bg-card-hover) !important;
    border-color: var(--border-glow);
    box-shadow: var(--shadow-neon-hover);
  }

  .hud-trigger-circle {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    color: var(--text-secondary);
    position: relative;
    transition: var(--transition-fast);
  }

  .hud-trigger-circle:hover {
    color: #ffffff;
  }

  .hud-alert-dot {
    position: absolute;
    top: 10px;
    right: 10px;
    width: 6px;
    height: 6px;
    background: #ffffff;
    border-radius: 50%;
    box-shadow: 0 0 6px #ffffff;
  }

  .hud-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 14px 16px;
    background: var(--bg-card);
    border-bottom: 1px solid var(--border-glass);
    cursor: pointer;
    user-select: none;
  }

  .header-left {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .hud-dot {
    width: 8px;
    height: 8px;
    background-color: var(--text-primary);
    border-radius: 50%;
    box-shadow: 0 0 8px var(--text-primary);
  }

  .animate-pulse {
    animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
  }

  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.4; }
  }

  .hud-header h3 {
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.12em;
    color: var(--text-primary);
    margin: 0;
  }

  .collapse-btn {
    background: transparent;
    border: none;
    color: var(--text-muted);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 6px;
    border-radius: 50%;
    transition: var(--transition-fast);
  }

  .collapse-btn:hover {
    background: rgba(255, 255, 255, 0.05);
    color: #ffffff;
  }

  .hud-body {
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    background: var(--bg-card);
  }

  .hud-section {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .hud-label {
    font-size: 0.62rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    color: var(--text-muted);
  }

  .profile-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
  }

  .profile-btn {
    background: rgba(128, 128, 128, 0.03);
    border: 1px solid var(--border-glass);
    border-radius: 8px;
    color: var(--text-secondary);
    padding: 8px 4px;
    font-size: 0.68rem;
    font-weight: 500;
    cursor: pointer;
    transition: var(--transition-fast);
  }

  .profile-btn:hover {
    background: rgba(128, 128, 128, 0.08);
    color: var(--text-primary);
  }

  .profile-btn.active {
    background: var(--text-primary);
    border-color: var(--text-primary);
    color: var(--bg-main);
  }

  .slider-group {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .slider-row {
    display: flex;
    justify-content: space-between;
    font-size: 0.68rem;
    color: var(--text-secondary);
  }

  .value-highlight {
    color: var(--text-primary);
    font-family: monospace;
  }

  input[type="range"] {
    -webkit-appearance: none;
    width: 100%;
    height: 4px;
    background: var(--border-glass);
    border-radius: 2px;
    outline: none;
  }

  input[type="range"]::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: var(--text-primary);
    cursor: pointer;
    box-shadow: 0 0 6px var(--text-primary);
    transition: var(--transition-fast);
  }

  input[type="range"]::-webkit-slider-thumb:hover {
    transform: scale(1.2);
  }

  /* Database configuration styling */
  .db-config-group {
    display: flex;
    flex-direction: column;
    gap: 6px;
    position: relative;
  }

  .db-input {
    background: rgba(128, 128, 128, 0.02);
    border: 1px solid var(--border-glass);
    color: var(--text-primary);
    padding: 8px 12px;
    font-size: 0.72rem;
    border-radius: 8px;
    outline: none;
    transition: var(--transition-fast);
    font-family: monospace;
    width: 100%;
  }

  .db-input:focus {
    border-color: var(--border-glow);
  }

  .db-status-badge {
    align-self: flex-start;
    font-size: 0.55rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    padding: 2px 6px;
    border-radius: 4px;
    text-transform: uppercase;
  }

  .db-status-badge.live {
    background: rgba(128, 128, 128, 0.08);
    color: var(--text-primary);
    border: 1px solid var(--border-glass);
  }

  .db-status-badge.mock {
    background: rgba(128, 128, 128, 0.02);
    color: var(--text-muted);
    border: 1px solid var(--border-glass);
  }

  /* Background telemetry style */
  .bg-telemetry-box {
    background: rgba(128, 128, 128, 0.02);
    border: 1px solid var(--border-glass);
    padding: 10px;
    border-radius: 8px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    text-align: left;
  }

  .bg-telemetry-row {
    display: flex;
    justify-content: space-between;
    font-size: 0.68rem;
    color: var(--text-secondary);
  }

  .bg-log-box {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.65rem;
    color: var(--text-muted);
    background: rgba(0, 0, 0, 0.05);
    padding: 6px 8px;
    border-radius: 6px;
    overflow: hidden;
  }

  .bg-log-box span.log-text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    width: 100%;
  }

  .log-indicator {
    width: 6px;
    height: 6px;
    background: var(--text-muted);
    border-radius: 50%;
    flex-shrink: 0;
  }

  .log-indicator.active {
    background: var(--text-primary);
    box-shadow: 0 0 6px var(--text-primary);
    animation: flash-pulse 1s infinite alternate;
  }

  @keyframes flash-pulse {
    0% { opacity: 0.3; }
    100% { opacity: 1; }
  }

  .metric-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 8px;
  }

  .metric-card {
    background: rgba(128, 128, 128, 0.02);
    border: 1px solid var(--border-glass);
    border-radius: 8px;
    padding: 10px 8px;
    text-align: center;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .metric-val {
    font-family: monospace;
    font-size: 0.9rem;
    font-weight: 700;
    color: var(--text-primary);
  }

  .metric-val.text-emerald {
    color: var(--text-secondary);
  }

  .metric-lbl {
    font-size: 0.52rem;
    font-weight: 600;
    letter-spacing: 0.05em;
    color: var(--text-muted);
  }

  .hud-footer {
    border-top: 1px solid var(--border-glass);
    padding-top: 10px;
    font-size: 0.6rem;
    color: var(--text-muted);
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .status-indicator {
    color: var(--text-secondary);
  }
</style>
