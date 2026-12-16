/**
 * ==========================================================================
 * DOMAINPULSE AI — INTERACTIVE FRONTEND APPLICATION
 * ==========================================================================
 * A vanilla JavaScript ES6+ application with Three.js 3D hero experience,
 * tactile 3D card physics, domain discovery engine, and Flask API readiness.
 *
 * Architecture:
 * - MockDataService: Sample data generator (switch to Flask API easily)
 * - AppState: Centralized state management
 * - RenderEngine: DOM manipulation and card rendering
 * - ThreeHero: Interactive 3D globe/floaters experience
 * - UIController: Event listeners and user interactions
 * ==========================================================================
 */

/* ==========================================================================
   CONFIGURATION & API SETTINGS
   ========================================================================== */
const CONFIG = {
  // Toggle between mock data and real Flask backend
  USE_MOCK_DATA: false,
  API_BASE_URL: "/api",
  STORAGE_KEY: "domainpulse_saved_leads",
  CLIENT_ID_KEY: "domainpulse_client_id",
  ANIMATION_FRAME_RATE: 60,
  TILT_MAX_ROTATION: 16, // degrees
  TILT_SMOOTHING: 0.1,
};

/* ==========================================================================
   MOCK DATASET — REALISTIC SAMPLE DOMAIN REGISTRATIONS
   ==========================================================================
   Note: These are illustrative examples for demo purposes only.
   Domain registration does NOT guarantee an actual business exists.
   ========================================================================== */
const MOCK_DOMAINS = [
  {
    id: 1,
    domain: "smarthealthcare.ai",
    industry: "Healthcare",
    registeredDate: "2026-12-15T10:30:00Z",
    tld: ".ai",
    leadScore: 94,
    description: "AI-powered healthcare diagnostics and patient management platform.",
    keywords: ["Healthcare", "AI", "Smart"],
    status: "parking",
  },
  {
    id: 2,
    domain: "digitalhealthhub.com",
    industry: "Healthcare",
    registeredDate: "2026-12-15T07:15:00Z",
    tld: ".com",
    leadScore: 89,
    description: "Digital health records and telemedicine consultation hub.",
    keywords: ["Digital Health", "Telemedicine"],
    status: "parking",
  },
  {
    id: 3,
    domain: "futuremedicaltech.in",
    industry: "Healthcare",
    registeredDate: "2026-12-14T18:45:00Z",
    tld: ".in",
    leadScore: 76,
    description: "Medical technology innovations for emerging markets.",
    keywords: ["Medical", "Technology"],
    status: "parking",
  },
  {
    id: 4,
    domain: "neuroflow.ai",
    industry: "Artificial Intelligence",
    registeredDate: "2026-12-15T14:20:00Z",
    tld: ".ai",
    leadScore: 97,
    description: "Neural network optimization and deep learning infrastructure.",
    keywords: ["AI", "Neural Networks", "Deep Learning"],
    status: "active",
  },
  {
    id: 5,
    domain: "quantummind.tech",
    industry: "Artificial Intelligence",
    registeredDate: "2026-12-15T09:00:00Z",
    tld: ".tech",
    leadScore: 91,
    description: "Quantum computing applications for machine learning.",
    keywords: ["Quantum", "AI", "ML"],
    status: "parking",
  },
  {
    id: 6,
    domain: "aiventures.io",
    industry: "Artificial Intelligence",
    registeredDate: "2026-12-13T16:30:00Z",
    tld: ".io",
    leadScore: 82,
    description: "Venture capital firm focused on AI startups.",
    keywords: ["AI", "Ventures", "Startup"],
    status: "parking",
  },
  {
    id: 7,
    domain: "finflowpro.com",
    industry: "Finance",
    registeredDate: "2026-12-15T11:45:00Z",
    tld: ".com",
    leadScore: 88,
    description: "Automated financial workflow and payment processing solutions.",
    keywords: ["Finance", "Payments", "FinTech"],
    status: "parking",
  },
  {
    id: 8,
    domain: "cryptovault.finance",
    industry: "Finance",
    registeredDate: "2026-12-14T20:00:00Z",
    tld: ".finance",
    leadScore: 79,
    description: "Cryptocurrency custody and digital asset management.",
    keywords: ["Crypto", "Finance", "Blockchain"],
    status: "parking",
  },
  {
    id: 9,
    domain: "smartbudget.ai",
    industry: "Finance",
    registeredDate: "2026-12-15T06:30:00Z",
    tld: ".ai",
    leadScore: 85,
    description: "AI-driven personal finance and budgeting assistant.",
    keywords: ["Finance", "AI", "Budget"],
    status: "active",
  },
  {
    id: 10,
    domain: "eduplatform.io",
    industry: "Education",
    registeredDate: "2026-12-14T14:15:00Z",
    tld: ".io",
    leadScore: 73,
    description: "Online learning management system for K-12 schools.",
    keywords: ["Education", "LMS", "E-learning"],
    status: "parking",
  },
  {
    id: 11,
    domain: "skillboost.tech",
    industry: "Education",
    registeredDate: "2026-12-15T08:00:00Z",
    tld: ".tech",
    leadScore: 81,
    description: "Micro-learning platform for professional skill development.",
    keywords: ["Education", "Skills", "Professional"],
    status: "parking",
  },
  {
    id: 12,
    domain: "learnai.edu",
    industry: "Education",
    registeredDate: "2026-12-13T12:00:00Z",
    tld: ".edu",
    leadScore: 92,
    description: "AI-powered adaptive learning curriculum engine.",
    keywords: ["Education", "AI", "Adaptive Learning"],
    status: "active",
  },
  {
    id: 13,
    domain: "cloudnative.dev",
    industry: "Technology",
    registeredDate: "2026-12-15T15:30:00Z",
    tld: ".dev",
    leadScore: 87,
    description: "Cloud-native application development framework and tools.",
    keywords: ["Cloud", "DevOps", "Development"],
    status: "parking",
  },
  {
    id: 14,
    domain: "apiforge.io",
    industry: "Technology",
    registeredDate: "2026-12-14T10:45:00Z",
    tld: ".io",
    leadScore: 84,
    description: "Low-code API development and integration platform.",
    keywords: ["API", "Development", "Integration"],
    status: "parking",
  },
  {
    id: 15,
    domain: "cybershield.security",
    industry: "Technology",
    registeredDate: "2026-12-15T12:00:00Z",
    tld: ".security",
    leadScore: 90,
    description: "Enterprise cybersecurity monitoring and threat detection.",
    keywords: ["Security", "Cybersecurity", "Enterprise"],
    status: "parking",
  },
  {
    id: 16,
    domain: "greensolar.energy",
    industry: "Renewable Energy",
    registeredDate: "2026-12-14T09:30:00Z",
    tld: ".energy",
    leadScore: 78,
    description: "Residential solar panel installation and monitoring services.",
    keywords: ["Solar", "Renewable", "Energy"],
    status: "parking",
  },
  {
    id: 17,
    domain: "windfarmtech.com",
    industry: "Renewable Energy",
    registeredDate: "2026-12-13T17:00:00Z",
    tld: ".com",
    leadScore: 75,
    description: "Wind turbine optimization and farm management software.",
    keywords: ["Wind", "Renewable", "Turbine"],
    status: "parking",
  },
  {
    id: 18,
    domain: "ecobattery.io",
    industry: "Renewable Energy",
    registeredDate: "2026-12-15T13:15:00Z",
    tld: ".io",
    leadScore: 86,
    description: "Next-generation energy storage and battery technology.",
    keywords: ["Battery", "Storage", "Clean Energy"],
    status: "active",
  },
  {
    id: 19,
    domain: "shopflow.store",
    industry: "E-commerce",
    registeredDate: "2026-12-15T10:00:00Z",
    tld: ".store",
    leadScore: 80,
    description: "E-commerce platform for small business online storefronts.",
    keywords: ["E-commerce", "Retail", "Store"],
    status: "parking",
  },
  {
    id: 20,
    domain: "marketpulse.shop",
    industry: "E-commerce",
    registeredDate: "2026-12-14T15:45:00Z",
    tld: ".shop",
    leadScore: 77,
    description: "Market analytics and trend tracking for online retailers.",
    keywords: ["E-commerce", "Analytics", "Retail"],
    status: "parking",
  },
  {
    id: 21,
    domain: "buydirect.market",
    industry: "E-commerce",
    registeredDate: "2026-12-15T07:30:00Z",
    tld: ".market",
    leadScore: 83,
    description: "Direct-to-consumer marketplace connecting brands with buyers.",
    keywords: ["D2C", "Marketplace", "E-commerce"],
    status: "parking",
  },
];

/* ==========================================================================
   STATE MANAGEMENT
   ========================================================================== */
const AppState = {
  allDomains: [],
  filteredDomains: [],
  savedLeadIds: [],
  savedDomains: [],
  currentDomain: null,
  clientId: "",
  lastResultTotal: 0,
  requestSequence: 0,
  currentSearch: "",
  currentIndustry: "ALL",
  currentSort: "NEWEST",
  currentDateFilter: "ALL",
  isLoading: false,

  // Initialize state from localStorage
  init() {
    try {
      this.clientId = localStorage.getItem(CONFIG.CLIENT_ID_KEY) || "";
      if (!this.clientId) {
        this.clientId = window.crypto?.randomUUID
          ? window.crypto.randomUUID()
          : `client-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
        localStorage.setItem(CONFIG.CLIENT_ID_KEY, this.clientId);
      }
      const saved = localStorage.getItem(CONFIG.STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        this.savedLeadIds = Array.isArray(parsed)
          ? [...new Set(parsed.map(Number).filter(id => Number.isInteger(id) && id > 0))]
          : [];
      }
    } catch (e) {
      console.warn("Browser storage is unavailable; saved leads will rely on the server for this session.", e);
      this.clientId = `client-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
      this.savedLeadIds = [];
    }
  },

  // Save current state to localStorage
  saveToStorage() {
    try {
      localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(this.savedLeadIds));
    } catch (e) {
      console.warn("Could not persist the local saved-lead cache.", e);
    }
  },

  // Toggle save status for a domain
  toggleSave(domainId) {
    const index = this.savedLeadIds.indexOf(domainId);
    if (index > -1) {
      this.savedLeadIds.splice(index, 1);
      return false; // Was removed
    } else {
      this.savedLeadIds.push(domainId);
      return true; // Was added
    }
  },

  // Check if domain is saved
  isSaved(domainId) {
    return this.savedLeadIds.includes(domainId);
  },
};

/* ==========================================================================
   DATA SERVICE LAYER (Mock Data + Flask API Ready)
   ========================================================================== */
const MockDataService = {
  async request(path, options = {}) {
    const headers = new Headers(options.headers || {});
    headers.set("Accept", "application/json");
    if (AppState.clientId) headers.set("X-Client-ID", AppState.clientId);
    if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
    const response = await fetch(`${CONFIG.API_BASE_URL}${path}`, {
      ...options,
      headers,
      cache: "no-store",
    });
    if (!response.ok) {
      let message = `Request failed (${response.status})`;
      try {
        const payload = await response.json();
        message = payload?.error?.message || message;
      } catch (_) { /* retain HTTP fallback message */ }
      throw new Error(message);
    }
    return response;
  },

  // Simulate API delay
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  },

  // Get all domains (with optional search/filter)
  async getDomains(options = {}) {
    if (!CONFIG.USE_MOCK_DATA) {
      const params = new URLSearchParams({
        search: options.search || "",
        industry: options.industry || "ALL",
        sort: options.sort || "NEWEST",
        dateFilter: options.dateFilter || "ALL",
        limit: "1000",
      });
      const response = await this.request(`/domains?${params}`);
      const payload = await response.json();
      AppState.lastResultTotal = Number(payload.total ?? payload.items?.length ?? 0);
      return Array.isArray(payload) ? payload : (Array.isArray(payload.items) ? payload.items : []);
    }
    await this.delay(400); // Simulate network latency

    let results = [...MOCK_DOMAINS];

    // Apply search filter
    if (options.search) {
      const searchLower = options.search.toLowerCase();
      results = results.filter(d =>
        d.domain.toLowerCase().includes(searchLower) ||
        d.industry.toLowerCase().includes(searchLower) ||
        d.keywords.some(k => k.toLowerCase().includes(searchLower))
      );
    }

    // Apply industry filter
    if (options.industry && options.industry !== "ALL") {
      results = results.filter(d => d.industry === options.industry);
    }

    // Apply date filter
    if (options.dateFilter && options.dateFilter !== "ALL") {
      const now = new Date();
      results = results.filter(d => {
        const regDate = new Date(d.registeredDate);
        const diffDays = (now - regDate) / (1000 * 60 * 60 * 24);

        switch (options.dateFilter) {
          case "TODAY": return diffDays <= 1;
          case "WEEK": return diffDays <= 7;
          case "MONTH": return diffDays <= 30;
          default: return true;
        }
      });
    }

    // Apply sorting
    if (options.sort) {
      switch (options.sort) {
        case "NEWEST":
          results.sort((a, b) => new Date(b.registeredDate) - new Date(a.registeredDate));
          break;
        case "SCORE_DESC":
          results.sort((a, b) => b.leadScore - a.leadScore);
          break;
        case "ALPHA_ASC":
          results.sort((a, b) => a.domain.localeCompare(b.domain));
          break;
      }
    }

    AppState.lastResultTotal = results.length;
    return results;
  },

  // Get analytics data
  async getAnalytics() {
    if (!CONFIG.USE_MOCK_DATA) {
      const response = await this.request("/analytics");
      return response.json();
    }
    await this.delay(300);

    const totalDomains = MOCK_DOMAINS.length;
    const todayCount = MOCK_DOMAINS.filter(d => {
      const regDate = new Date(d.registeredDate);
      const now = new Date();
      const diffDays = (now - regDate) / (1000 * 60 * 60 * 24);
      return diffDays <= 1;
    }).length;

    const highLeads = MOCK_DOMAINS.filter(d => d.leadScore >= 80).length;
    const industries = [...new Set(MOCK_DOMAINS.map(d => d.industry))].length;

    // Industry distribution for chart
    const industryDist = {};
    MOCK_DOMAINS.forEach(d => {
      industryDist[d.industry] = (industryDist[d.industry] || 0) + 1;
    });

    return {
      totalDomains,
      todayCount,
      highLeads,
      industriesCount: industries,
      industryDistribution: industryDist,
    };
  },

  async getDomain(domainId) {
    const inMemory = AppState.allDomains.find(domain => Number(domain.id) === Number(domainId))
      || AppState.savedDomains.find(domain => Number(domain.id) === Number(domainId));
    if (CONFIG.USE_MOCK_DATA) return inMemory || MOCK_DOMAINS.find(domain => domain.id === Number(domainId));
    if (inMemory) return inMemory;
    const response = await this.request(`/domains/${encodeURIComponent(domainId)}`);
    return response.json();
  },

  async getSavedLeads() {
    if (CONFIG.USE_MOCK_DATA) {
      const items = MOCK_DOMAINS.filter(domain => AppState.isSaved(domain.id));
      return { items, ids: items.map(item => item.id), total: items.length };
    }
    const response = await this.request("/saved-leads");
    return response.json();
  },

  async saveLead(domainId) {
    const response = await this.request("/saved-leads", {
      method: "POST",
      body: JSON.stringify({ domain_id: Number(domainId) }),
    });
    return response.json();
  },

  async removeSavedLead(domainId) {
    const response = await this.request(`/saved-leads/${encodeURIComponent(domainId)}`, { method: "DELETE" });
    return response.json();
  },

  async clearSavedLeads() {
    const response = await this.request("/saved-leads", { method: "DELETE" });
    return response.json();
  },
};

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

/* ==========================================================================
   RENDER ENGINE — DOM MANIPULATION & CARD GENERATION
   ========================================================================== */
const RenderEngine = {
  // Format date to readable string
  formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffHours = (now - date) / (1000 * 60 * 60);

    if (diffHours < 24) {
      const hoursAgo = Math.floor(diffHours);
      return `${hoursAgo}h ago`;
    } else if (diffHours < 168) {
      const daysAgo = Math.floor(diffHours / 24);
      return `${daysAgo}d ago`;
    } else {
      return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    }
  },

  // Get industry CSS class
  getIndustryClass(industry) {
    const map = {
      "Healthcare": "healthcare",
      "Artificial Intelligence": "ai",
      "Finance": "finance",
      "Education": "education",
      "Renewable Energy": "renewable",
      "Technology": "tech",
      "E-commerce": "ecommerce",
    };
    return map[industry] || "";
  },

  // Get score badge class
  getScoreClass(score) {
    if (score >= 80) return "high";
    if (score >= 50) return "medium";
    return "low";
  },

  // Generate HTML for a single domain card
  createDomainCard(domain, isSavedView = false) {
    const isSaved = AppState.isSaved(domain.id);
    const industryClass = this.getIndustryClass(domain.industry);
    const scoreClass = this.getScoreClass(domain.leadScore);
    const formattedDate = this.formatDate(domain.registeredDate);

    return `
      <article class="domain-card tilt-card" data-domain-id="${domain.id}" data-tilt>
        <div>
          <div class="card-top-bar">
            <span class="industry-chip ${industryClass}">${escapeHTML(domain.industry)}</span>
            <span class="card-score-pill ${scoreClass}">
              <i class="fa-solid fa-bolt"></i> ${domain.leadScore}
            </span>
          </div>

          <h3 class="card-domain-name">${escapeHTML(domain.domain)}</h3>
          <p class="card-reg-date">
            <i class="fa-regular fa-calendar"></i> Registered ${escapeHTML(formattedDate)} • ${escapeHTML(domain.tld)}
          </p>

          <p class="card-description">${escapeHTML(domain.description)}</p>
        </div>

        <div class="card-actions-bar">
          <button class="tactile-btn btn-secondary btn-sm inspect-btn" data-action="inspect">
            <i class="fa-solid fa-magnifying-glass"></i>
            <span>Inspect</span>
          </button>

          <button class="bookmark-icon-btn ${isSaved ? "saved" : ""}" data-action="bookmark" aria-label="Bookmark domain">
            <i class="fa-${isSaved ? "solid" : "regular"} fa-bookmark"></i>
          </button>
        </div>
      </article>
    `;
  },

  // Render domain cards grid
  async renderDomains(domains, containerId = "domain-cards-grid") {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (domains.length === 0) {
      container.innerHTML = "";
      const counterEl = document.getElementById("visible-results-count");
      if (counterEl) counterEl.textContent = "0";
      document.getElementById("discovery-empty")?.classList.remove("hidden");
      document.getElementById("discovery-loading")?.classList.add("hidden");
      return;
    }

    document.getElementById("discovery-empty")?.classList.add("hidden");
    container.innerHTML = domains.map(d => this.createDomainCard(d)).join("");

    // Update results counter
    const counterEl = document.getElementById("visible-results-count");
    if (counterEl) counterEl.textContent = Number(AppState.lastResultTotal || domains.length).toLocaleString();

    // Initialize tilt effects on new cards
    TiltController.initCards();

    // Attach event listeners to new cards
    this.attachCardListeners(container);
  },

  // Attach click listeners to cards
  attachCardListeners(container) {
    container.querySelectorAll("[data-action]").forEach(btn => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const card = btn.closest(".domain-card");
        const domainId = parseInt(card.dataset.domainId);
        const action = btn.dataset.action;

        if (action === "inspect") {
          UIController.openDomainModal(domainId);
        } else if (action === "bookmark") {
          UIController.toggleBookmark(domainId, btn);
        }
      });
    });
  },

  // Render saved leads
  renderSavedLeads() {
    const savedDomains = AppState.savedDomains || [];
    const container = document.getElementById("saved-cards-grid");
    const emptyState = document.getElementById("saved-empty-state");

    if (!container || !emptyState) return;

    if (savedDomains.length === 0) {
      container.classList.add("hidden");
      emptyState.classList.remove("hidden");
    } else {
      emptyState.classList.add("hidden");
      container.classList.remove("hidden");
      container.innerHTML = savedDomains.map(d => this.createDomainCard(d, true)).join("");
      TiltController.initCards();
      this.attachCardListeners(container);
    }

    // Update badge count
    const badgeEl = document.getElementById("saved-badge-count");
    if (badgeEl) badgeEl.textContent = savedDomains.length;
  },

  // Render statistics
  renderStats(analytics) {
    const animateValue = (elementId, endValue) => {
      const el = document.getElementById(elementId);
      if (!el) return;

      const startValue = 0;
      const duration = 1500;
      const startTime = performance.now();

      const animate = (currentTime) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // Easing function (ease-out-quart)
        const eased = 1 - Math.pow(1 - progress, 4);
        const currentValue = Math.floor(startValue + (endValue - startValue) * eased);

        el.textContent = currentValue.toLocaleString();

        if (progress < 1) {
          requestAnimationFrame(animate);
        }
      };

      requestAnimationFrame(animate);
    };

    animateValue("stat-total-domains", analytics.totalDomains);
    animateValue("stat-new-today", analytics.todayCount);
    animateValue("stat-potential-leads", analytics.highLeads);
    animateValue("stat-industries-count", analytics.industriesCount);

    const liveCount = document.getElementById("live-indexed-count");
    if (liveCount) liveCount.textContent = Number(analytics.todayCount || 0).toLocaleString();

    // Reuse the existing score-tier boxes and styles with current database counts.
    const scoreDistribution = analytics.scoreDistribution || {};
    const tiers = [
      { key: "high", selector: ".score-tier-box.high" },
      { key: "medium", selector: ".score-tier-box.medium" },
      { key: "low", selector: ".score-tier-box.low" },
    ];
    const maxTier = Math.max(1, ...tiers.map(tier => Number(scoreDistribution[tier.key] || 0)));
    tiers.forEach(tier => {
      const box = document.querySelector(tier.selector);
      const count = Number(scoreDistribution[tier.key] || 0);
      const countEl = box?.querySelector(".tier-count");
      const barEl = box?.querySelector(".tier-bar-fill");
      if (countEl) countEl.textContent = `${count.toLocaleString()} Leads`;
      if (barEl) barEl.style.width = `${Math.round((count / maxTier) * 100)}%`;
    });

    const refreshLabel = document.querySelector(".analytics-refresh-time");
    if (refreshLabel && analytics.lastUpdated) {
      const textNode = [...refreshLabel.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
      if (textNode) textNode.textContent = ` Updated ${new Date(analytics.lastUpdated).toLocaleString()}`;
    }
  },

  // Render analytics charts (SVG-based)
  renderCharts(analytics) {
    // Industry Distribution Donut Chart
    const industryContainer = document.getElementById("industry-chart-container");
    if (industryContainer) {
      const data = Object.entries(analytics.industryDistribution || {}).filter(([, val]) => Number(val) > 0);
      const total = data.reduce((sum, [, val]) => sum + Number(val), 0);
      const colors = ["#00f5d4", "#7b2cbf", "#10b981", "#f59e0b", "#38bdf8", "#a78bfa", "#f43f5e", "#4ade80"];

      if (!total) industryContainer.textContent = "No classified domain data available yet.";
      else {
      let cumulativePercent = 0;
      const segments = data.map(([industry, count], i) => {
        const percent = count / total;
        const startAngle = cumulativePercent * 360;
        const endAngle = (cumulativePercent + percent) * 360;
        cumulativePercent += percent;

        // Calculate SVG path for arc segment
        const startRad = (startAngle - 90) * (Math.PI / 180);
        const endRad = (endAngle - 90) * (Math.PI / 180);
        const cx = 100, cy = 100, r = 80;

        const x1 = cx + r * Math.cos(startRad);
        const y1 = cy + r * Math.sin(startRad);
        const x2 = cx + r * Math.cos(endRad);
        const y2 = cy + r * Math.sin(endRad);

        const largeArc = percent > 0.5 ? 1 : 0;

        return `
          <path d="M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z"
                fill="${colors[i % colors.length]}"
                opacity="0.85">
            <title>${industry}: ${count} domains</title>
          </path>
        `;
      }).join("");

      industryContainer.innerHTML = `
        <svg viewBox="0 0 200 200" style="width: 100%; height: 100%; max-width: 220px;">
          <defs>
            <filter id="glow">
              <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>
          ${segments}
          <circle cx="100" cy="100" r="50" fill="var(--bg-surface)"/>
        </svg>
        <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; justify-content: center;">
          ${data.map(([industry, count], i) => `
            <div style="display: flex; align-items: center; gap: 6px; font-size: 0.75rem; color: var(--text-secondary);">
              <span style="width: 10px; height: 10px; border-radius: 2px; background: ${colors[i % colors.length]};"></span>
              ${escapeHTML(industry)}
            </div>
          `).join("")}
        </div>
      `;
      }
    }

    // Trend line is based on stored registration dates.
    const trendContainer = document.getElementById("trend-chart-container");
    if (trendContainer) {
      const trend = analytics.dailyTrend || [];
      const days = trend.map(item => new Date(`${item.date}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }));
      const values = trend.map(item => Number(item.count) || 0);
      if (!values.length) {
        trendContainer.textContent = "No registration trend data available yet.";
      } else {
      const maxVal = Math.max(1, ...values);
      const width = 320;
      const height = 180;
      const padding = 30;

      const points = values.map((val, i) => {
        const x = padding + (i * (width - 2 * padding) / (values.length - 1));
        const y = height - padding - ((val / maxVal) * (height - 2 * padding));
        return `${x},${y}`;
      }).join(" ");

      const areaPoints = `${padding},${height - padding} ${points} ${width - padding},${height - padding}`;

      trendContainer.innerHTML = `
        <svg viewBox="0 0 ${width} ${height}" style="width: 100%; height: 100%;">
          <defs>
            <linearGradient id="trendGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" style="stop-color: var(--accent-cyan); stop-opacity: 0.4"/>
              <stop offset="100%" style="stop-color: var(--accent-cyan); stop-opacity: 0"/>
            </linearGradient>
          </defs>

          <!-- Grid lines -->
          ${[0, 1, 2, 3].map(i => {
            const y = padding + (i * (height - 2 * padding) / 3);
            return `<line x1="${padding}" y1="${y}" x2="${width - padding}" y2="${y}" stroke="var(--border-subtle)" stroke-dasharray="4"/>`;
          }).join("")}

          <!-- Area fill -->
          <polygon points="${areaPoints}" fill="url(#trendGradient)"/>

          <!-- Line -->
          <polyline points="${points}" fill="none" stroke="var(--accent-cyan)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>

          <!-- Data points -->
          ${values.map((val, i) => {
            const x = padding + (i * (width - 2 * padding) / (values.length - 1));
            const y = height - padding - ((val / maxVal) * (height - 2 * padding));
            return `<circle cx="${x}" cy="${y}" r="5" fill="var(--bg-surface)" stroke="var(--accent-cyan)" stroke-width="2"/>`;
          }).join("")}

          <!-- X-axis labels -->
          ${days.map((day, i) => {
            const x = padding + (i * (width - 2 * padding) / (days.length - 1));
            return `<text x="${x}" y="${height - 8}" text-anchor="middle" fill="var(--text-secondary)" font-size="11">${day}</text>`;
          }).join("")}
        </svg>
      `;
      }
    }
  },

  // Show/hide loading state
  setLoading(isLoading) {
    const loadingEl = document.getElementById("discovery-loading");
    const gridEl = document.getElementById("domain-cards-grid");

    if (isLoading) {
      loadingEl?.classList.remove("hidden");
      gridEl?.classList.add("hidden");
      document.getElementById("discovery-empty")?.classList.add("hidden");
    } else {
      loadingEl?.classList.add("hidden");
      gridEl?.classList.remove("hidden");
    }
  },

  // Show toast notification
  showToast(message, type = "success") {
    const toast = document.getElementById("toast-notification");
    const toastMsg = document.getElementById("toast-message");
    const toastIcon = document.getElementById("toast-icon");

    if (!toast || !toastMsg || !toastIcon) return;

    toastMsg.textContent = message;
    toastIcon.className = `toast-icon fa-solid fa-${type === "success" ? "circle-check" : "circle-xmark"}`;
    toastIcon.style.color = type === "success" ? "var(--accent-cyan)" : "var(--accent-rose)";

    toast.classList.remove("hidden");

    setTimeout(() => {
      toast.classList.add("hidden");
    }, 3000);
  },
};

/* ==========================================================================
   3D TILT CONTROLLER — PERSPECTIVE PHYSICS
   ========================================================================== */
const TiltController = {
  cards: [],

  initCards() {
    this.cards = document.querySelectorAll("[data-tilt]");
    this.cards.forEach(card => {
      if (card.dataset.tiltInitialized === "true") return;
      card.dataset.tiltInitialized = "true";
      card.addEventListener("mousemove", (e) => this.handleMouseMove(e, card));
      card.addEventListener("mouseleave", (e) => this.handleMouseLeave(e, card));
    });
  },

  handleMouseMove(e, card) {
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Calculate rotation based on cursor position
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateY = ((x - centerX) / centerX) * CONFIG.TILT_MAX_ROTATION;
    const rotateX = -((y - centerY) / centerY) * CONFIG.TILT_MAX_ROTATION;

    // Apply transform with perspective
    card.style.transform = `
      perspective(1000px)
      rotateX(${rotateX}deg)
      rotateY(${rotateY}deg)
      scale3d(1.02, 1.02, 1.02)
    `;

    // Dynamic specular highlight following cursor
    const highlightX = (x / rect.width) * 100;
    const highlightY = (y / rect.height) * 100;
    card.style.background = `
      radial-gradient(circle at ${highlightX}% ${highlightY}%, rgba(255, 255, 255, 0.08) 0%, transparent 50%),
      rgba(16, 23, 37, 0.7)
    `;
  },

  handleMouseLeave(e, card) {
    card.style.transform = `
      perspective(1000px)
      rotateX(0deg)
      rotateY(0deg)
      scale3d(1, 1, 1)
    `;
    card.style.background = `rgba(16, 23, 37, 0.7)`;
  },
};

/* ==========================================================================
   THREE.JS HERO EXPERIENCE — FLOATING GLASS MATRIX
   ========================================================================== */
const ThreeHero = {
  scene: null,
  camera: null,
  renderer: null,
  particles: null,
  floatingCards: [],
  mouseX: 0,
  mouseY: 0,
  targetRotationX: 0,
  targetRotationY: 0,

  init() {
    const canvas = document.getElementById("three-hero-canvas");
    if (!canvas) return;
    if (typeof THREE === "undefined") {
      console.warn("Three.js could not be loaded; the rest of the application will continue without the hero animation.");
      return;
    }

    // Scene setup
    this.scene = new THREE.Scene();

    // Camera setup
    this.camera = new THREE.PerspectiveCamera(
      60,
      canvas.clientWidth / canvas.clientHeight,
      0.1,
      1000
    );
    this.camera.position.z = 5;

    // Renderer setup
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch (error) {
      console.warn("WebGL is unavailable; the Three.js hero animation is disabled.", error);
      return;
    }
    this.renderer.setSize(canvas.clientWidth, canvas.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Create particle sphere (representing global domain network)
    this.createParticleSphere();

    // Create floating glass panels
    this.createFloatingPanels();

    // Add ambient lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    this.scene.add(ambientLight);

    // Add point lights for dramatic effect
    const cyanLight = new THREE.PointLight(0x00f5d4, 1, 10);
    cyanLight.position.set(2, 2, 2);
    this.scene.add(cyanLight);

    const violetLight = new THREE.PointLight(0x7b2cbf, 1, 10);
    violetLight.position.set(-2, -1, 2);
    this.scene.add(violetLight);

    // Event listeners
    canvas.addEventListener("mousemove", (e) => this.handleMouseMove(e));
    canvas.addEventListener("wheel", (e) => this.handleScroll(e));

    // Handle resize
    window.addEventListener("resize", () => this.handleResize());

    // Start animation loop
    this.animate();
  },

  createParticleSphere() {
    const particleCount = 800;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    const cyan = new THREE.Color(0x00f5d4);
    const violet = new THREE.Color(0x7b2cbf);

    for (let i = 0; i < particleCount; i++) {
      // Spherical distribution
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const radius = 2 + Math.random() * 0.5;

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);

      // Alternate colors
      const color = Math.random() > 0.5 ? cyan : violet;
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }

    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 0.03,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
    });

    this.particles = new THREE.Points(geometry, material);
    this.scene.add(this.particles);
  },

  createFloatingPanels() {
    // Create translucent glass-like rectangles
    const panelGeometry = new THREE.PlaneGeometry(0.8, 0.5);
    const panelMaterial = new THREE.MeshBasicMaterial({
      color: 0x101725,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
    });

    for (let i = 0; i < 5; i++) {
      const panel = new THREE.Mesh(panelGeometry, panelMaterial.clone());

      // Random positioning around the sphere
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const radius = 2.5 + Math.random() * 0.5;

      panel.position.x = radius * Math.sin(phi) * Math.cos(theta);
      panel.position.y = radius * Math.sin(phi) * Math.sin(theta);
      panel.position.z = radius * Math.cos(phi);

      // Random rotation
      panel.rotation.x = Math.random() * Math.PI;
      panel.rotation.y = Math.random() * Math.PI;

      // Store initial rotation for animation
      panel.userData = {
        rotationSpeed: 0.002 + Math.random() * 0.003,
        floatSpeed: 0.5 + Math.random() * 0.5,
        floatOffset: Math.random() * Math.PI * 2,
      };

      this.floatingCards.push(panel);
      this.scene.add(panel);
    }
  },

  handleMouseMove(e) {
    const rect = e.target.getBoundingClientRect();
    this.mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouseY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  },

  handleScroll(e) {
    this.camera.position.z += e.deltaY * 0.005;
    this.camera.position.z = Math.max(3, Math.min(8, this.camera.position.z));
  },

  handleResize() {
    const canvas = document.getElementById("three-hero-canvas");
    if (!canvas) return;

    this.camera.aspect = canvas.clientWidth / canvas.clientHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(canvas.clientWidth, canvas.clientHeight);
  },

  animate() {
    requestAnimationFrame(() => this.animate());

    const time = Date.now() * 0.001;

    // Rotate particle sphere slowly
    if (this.particles) {
      this.particles.rotation.y += 0.0005;
      this.particles.rotation.x += 0.0002;
    }

    // Animate floating panels
    this.floatingCards.forEach((panel, i) => {
      panel.rotation.y += panel.userData.rotationSpeed;
      panel.position.y += Math.sin(time * panel.userData.floatSpeed + panel.userData.floatOffset) * 0.002;

      // Face camera slightly
      panel.lookAt(this.camera.position);
    });

    // Camera subtle movement based on mouse
    this.targetRotationX = this.mouseY * 0.3;
    this.targetRotationY = this.mouseX * 0.3;

    this.camera.position.x += (this.targetRotationY - this.camera.position.x) * 0.05;
    this.camera.position.y += (this.targetRotationX - this.camera.position.y) * 0.05;
    this.camera.lookAt(this.scene.position);

    this.renderer.render(this.scene, this.camera);
  },
};

/* ==========================================================================
   UI CONTROLLER — EVENT LISTENERS & INTERACTIONS
   ========================================================================== */
const UIController = {
  setApiStatus(status, unavailable = false) {
    const label = document.getElementById("api-status-text");
    const dot = document.querySelector(".status-indicator-dot");
    if (!label || !dot) return;
    let message = "Mode: Backend unavailable";
    if (!unavailable && status) {
      if (status.mode === "demo") {
        message = status.providerConfigured
          ? "Mode: Demo Dataset · Provider Not Yet Imported"
          : "Mode: Demonstration Dataset · Not Real-Time";
      } else if (status.mode === "mixed") {
        message = "Mode: Demo + Imported Records · Not Real-Time";
      } else {
        message = "Mode: Imported Records · Not Real-Time";
      }
    }
    label.textContent = message;
    // Keep the existing amber demo indicator until a true streaming source exists.
    dot.className = "status-indicator-dot mock";

    const recordCount = status && !unavailable
      ? Number(status.demoRecords || 0) + Number(status.importedRecords || 0)
      : null;
    const countEl = document.getElementById("live-indexed-count");
    const statusText = document.querySelector(".live-status-pill .status-text");
    if (countEl && statusText) {
      countEl.textContent = recordCount === null ? "—" : recordCount.toLocaleString();
      const recordLabel = status?.mode === "demo"
        ? " Demo"
        : status?.mode === "mixed" ? " Stored" : " Imported";
      statusText.replaceChildren(countEl, document.createTextNode(recordCount === null ? " Backend Unavailable" : recordLabel));
    }

    const indexTitle = document.querySelector("#stats-dashboard .section-title");
    if (indexTitle) indexTitle.textContent = "Domain Lead Index";
    const recentLabel = document.querySelector("#stat-new-today");
    const recentLabelText = recentLabel?.closest(".stat-card")?.querySelector(".stat-label");
    if (recentLabelText) recentLabelText.textContent = "Records in Last 24 Hours";

    const heroSubtitle = document.querySelector(".hero-subtitle");
    if (heroSubtitle) {
      heroSubtitle.textContent = "DomainPulse AI demonstrates early domain-intelligence workflows using labeled sample records and records added through configured ingestion. No live registry feed is active; lead scores are research estimates, not proof that a business exists.";
    }
    const tickerLabel = document.querySelector(".hero-live-ticker .ticker-label");
    if (tickerLabel) {
      const icon = tickerLabel.querySelector("i");
      tickerLabel.replaceChildren(icon, document.createTextNode(" Stored Record Sample:"));
    }
    const loadingMessage = document.querySelector("#discovery-loading p");
    if (loadingMessage) loadingMessage.textContent = "Loading and filtering stored domain records...";

    const heroCards = document.querySelectorAll(".glass-float-card");
    heroCards.forEach((card, index) => {
      const domain = AppState.allDomains[index];
      if (!domain) {
        card.classList.add("hidden");
        return;
      }
      card.classList.remove("hidden");
      const extension = card.querySelector(".extension-pill");
      const scoreBadge = card.querySelector(".score-badge");
      const name = card.querySelector(".float-domain-name");
      const meta = card.querySelector(".float-meta");
      if (extension) extension.textContent = domain.tld || "";
      if (scoreBadge) {
        const icon = scoreBadge.querySelector("i");
        scoreBadge.classList.toggle("high-score", Number(domain.leadScore) >= 80);
        scoreBadge.replaceChildren(icon, document.createTextNode(` ${Number(domain.leadScore) || 0} ${domain.isDemo ? "Demo" : "Imported"} Score`));
      }
      if (name) name.textContent = domain.domain || "Domain unavailable";
      if (meta) meta.textContent = `${domain.industry || "Unclassified"} · ${domain.isDemo ? "Demo data · not live" : "Imported record · not live"}`;
    });
  },

  // Initialize all event listeners
  init() {
    // Search functionality
    const searchInput = document.getElementById("domain-search-input");
    const searchBtn = document.getElementById("execute-search-btn");
    const clearBtn = document.getElementById("clear-search-btn");

    searchBtn?.addEventListener("click", () => this.performSearch());
    searchInput?.addEventListener("input", () => {
      clearBtn?.classList.toggle("hidden", !searchInput.value);
    });
    searchInput?.addEventListener("keypress", (e) => {
      if (e.key === "Enter") this.performSearch();
    });
    clearBtn?.addEventListener("click", () => this.clearSearch());

    // Quick tag chips
    document.querySelectorAll(".quick-tag-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        const keyword = chip.dataset.keyword;
        if (searchInput) searchInput.value = keyword;
        clearBtn?.classList.remove("hidden");
        this.performSearch();
      });
    });

    // Industry filter switches
    document.querySelectorAll(".filter-switch").forEach(switchBtn => {
      switchBtn.addEventListener("click", () => {
        document.querySelectorAll(".filter-switch").forEach(s => s.classList.remove("active"));
        switchBtn.classList.add("active");
        AppState.currentIndustry = switchBtn.dataset.industry;
        this.applyFilters();
      });
    });

    // Sort and date filters
    document.getElementById("sort-order-select")?.addEventListener("change", (e) => {
      AppState.currentSort = e.target.value;
      this.applyFilters();
    });

    document.getElementById("date-filter-select")?.addEventListener("change", (e) => {
      AppState.currentDateFilter = e.target.value;
      this.applyFilters();
    });

    // Reset filters button
    document.getElementById("reset-filters-btn")?.addEventListener("click", () => this.resetFilters());

    // Modal controls
    document.getElementById("modal-backdrop-close")?.addEventListener("click", () => this.closeModal());
    document.getElementById("modal-close-x")?.addEventListener("click", () => this.closeModal());

    // Modal action buttons
    document.getElementById("modal-bookmark-btn")?.addEventListener("click", () => this.toggleModalBookmark());
    document.getElementById("modal-copy-btn")?.addEventListener("click", () => this.copyDomainName());

    // Saved leads actions
    document.getElementById("export-csv-btn")?.addEventListener("click", () => this.exportSavedToCSV());
    document.getElementById("clear-saved-btn")?.addEventListener("click", () => this.clearAllSaved());

    // Mobile navigation toggle
    document.getElementById("mobile-menu-toggle")?.addEventListener("click", () => {
      const navMenu = document.getElementById("nav-menu");
      navMenu?.classList.toggle("mobile-nav-active");
    });

    // Smooth scroll for nav links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
      anchor.addEventListener("click", (e) => {
        e.preventDefault();
        const targetId = anchor.getAttribute("href");
        const targetEl = document.querySelector(targetId);
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: "smooth" });
          // Close mobile menu if open
          document.getElementById("nav-menu")?.classList.remove("mobile-nav-active");
        }
      });
    });

    // Escape key closes modal
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") this.closeModal();
    });
  },

  // Perform search with loading state
  async performSearch() {
    const searchInput = document.getElementById("domain-search-input");
    AppState.currentSearch = searchInput?.value || "";
    await this.applyFilters();
  },

  // Clear search
  clearSearch() {
    const searchInput = document.getElementById("domain-search-input");
    if (searchInput) {
      searchInput.value = "";
      searchInput.focus();
    }
    document.getElementById("clear-search-btn")?.classList.add("hidden");
    this.performSearch();
  },

  // Apply all filters and render results
  async applyFilters() {
    const sequence = ++AppState.requestSequence;
    RenderEngine.setLoading(true);
    try {
      const results = await MockDataService.getDomains({
        search: AppState.currentSearch,
        industry: AppState.currentIndustry,
        sort: AppState.currentSort,
        dateFilter: AppState.currentDateFilter,
      });
      if (sequence !== AppState.requestSequence) return;
      AppState.filteredDomains = results;
      await RenderEngine.renderDomains(results);
    } catch (error) {
      if (sequence === AppState.requestSequence) {
        console.error("Could not load filtered domains:", error);
        RenderEngine.showToast(`Could not load domain records: ${error.message}`, "error");
      }
    } finally {
      if (sequence === AppState.requestSequence) RenderEngine.setLoading(false);
    }
  },

  // Reset all filters
  async resetFilters() {
    AppState.currentSearch = "";
    AppState.currentIndustry = "ALL";
    AppState.currentSort = "NEWEST";
    AppState.currentDateFilter = "ALL";

    document.getElementById("domain-search-input").value = "";
    document.getElementById("clear-search-btn")?.classList.add("hidden");

    // Reset filter switches
    document.querySelectorAll(".filter-switch").forEach(s => {
      s.classList.toggle("active", s.dataset.industry === "ALL");
    });

    // Reset selects
    document.getElementById("sort-order-select").value = "NEWEST";
    document.getElementById("date-filter-select").value = "ALL";

    await this.applyFilters();
  },

  // Open domain details modal
  async openDomainModal(domainId) {
    const modal = document.getElementById("domain-modal");
    if (!modal) return;
    let domain;
    try {
      domain = await MockDataService.getDomain(domainId);
    } catch (error) {
      RenderEngine.showToast(`Could not load domain details: ${error.message}`, "error");
      return;
    }
    if (!domain) {
      RenderEngine.showToast("Domain record is no longer available", "error");
      return;
    }
    AppState.currentDomain = domain;

    document.getElementById("modal-domain-title").textContent = domain.domain;
    document.getElementById("modal-industry-tag").textContent = domain.industry;
    document.getElementById("modal-tld-tag").textContent = domain.tld;
    const registeredEl = document.getElementById("modal-registered-date");
    const calendarIcon = registeredEl?.querySelector("i");
    if (registeredEl) {
      registeredEl.replaceChildren();
      if (calendarIcon) registeredEl.appendChild(calendarIcon);
      registeredEl.append(` Registered: ${new Date(domain.registeredDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}`);
    }

    const score = Math.max(0, Math.min(100, Number(domain.leadScore) || 0));
    document.getElementById("modal-score-value").textContent = score;
    const maxDashOffset = 264;
    document.getElementById("modal-gauge-bar").style.strokeDashoffset = maxDashOffset - (score / 100) * maxDashOffset;
    document.getElementById("modal-score-explanation").textContent = domain.scoreExplanation || this.getScoreExplanation(score);
    document.getElementById("modal-business-hypothesis").textContent = domain.description || "No description was supplied by the data source.";

    const keywordsContainer = document.getElementById("modal-keywords-container");
    keywordsContainer.replaceChildren(...(Array.isArray(domain.keywords) ? domain.keywords : []).map(keyword => {
      const chip = document.createElement("span");
      chip.className = "modal-chip";
      chip.textContent = keyword;
      return chip;
    }));

    const sourceTag = document.getElementById("modal-status-tag");
    if (sourceTag) {
      sourceTag.className = "verification-badge";
      sourceTag.replaceChildren();
      const sourceIcon = document.createElement("i");
      sourceIcon.className = domain.isDemo ? "fa-solid fa-flask" : "fa-solid fa-circle-info";
      sourceTag.append(sourceIcon, document.createTextNode(domain.isDemo ? " Demonstration example · unverified" : " Imported record · not independently verified"));
    }

    const statusEl = document.getElementById("modal-web-status");
    if (domain.isDemo) {
      statusEl.textContent = domain.status === "active" ? "Demo status: Website Active" : "Demo status: Registrar Parking";
      statusEl.className = "data-val status-parking";
    } else if (domain.status === "active") {
      statusEl.innerHTML = '<i class="fa-solid fa-globe"></i> Reported active (not independently checked)';
      statusEl.className = "data-val status-active";
    } else if (domain.status === "parking") {
      statusEl.innerHTML = '<i class="fa-solid fa-server"></i> Reported registrar parking';
      statusEl.className = "data-val status-parking";
    } else {
      statusEl.textContent = "Availability not checked";
      statusEl.className = "data-val";
    }

    const bookmarkBtn = document.getElementById("modal-bookmark-btn");
    const isSaved = AppState.isSaved(domainId);
    bookmarkBtn.innerHTML = isSaved
      ? '<i class="fa-solid fa-bookmark"></i> Saved'
      : '<i class="fa-regular fa-bookmark"></i> Save to My Leads';
    modal.classList.remove("hidden");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  },

  // Get score explanation based on score range
  getScoreExplanation(score) {
    if (score >= 80) {
      return "High commercial viability. Strong industry keyword match with premium TLD authority and brandability.";
    } else if (score >= 50) {
      return "Moderate potential. Relevant keywords detected but may use generic TLD or show parking patterns.";
    } else {
      return "Speculative registration. Generic keywords or short-term domain parking indicators detected.";
    }
  },

  async loadSavedLeads() {
    let payload = await MockDataService.getSavedLeads();
    // Migrate legacy local bookmarks once, when the new server-side list is empty.
    if (!CONFIG.USE_MOCK_DATA && !(payload.ids || []).length && AppState.savedLeadIds.length) {
      for (const id of [...AppState.savedLeadIds]) {
        try { await MockDataService.saveLead(id); }
        catch (error) { console.info(`Skipping legacy saved record ${id}: ${error.message}`); }
      }
      payload = await MockDataService.getSavedLeads();
    }
    AppState.savedLeadIds = (payload.ids || []).map(Number);
    AppState.savedDomains = payload.items || [];
    AppState.saveToStorage();
    return payload;
  },

  // Close modal
  closeModal() {
    const modal = document.getElementById("domain-modal");
    if (!modal) return;

    modal.classList.add("hidden");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  },

  async updateSavedLeadState(domainId, shouldSave) {
    try {
      let result;
      if (CONFIG.USE_MOCK_DATA) {
        if (AppState.isSaved(domainId) !== shouldSave) AppState.toggleSave(domainId);
        result = await MockDataService.getSavedLeads();
      } else if (shouldSave) {
        result = await MockDataService.saveLead(domainId);
      } else {
        result = await MockDataService.removeSavedLead(domainId);
      }
      AppState.savedLeadIds = (result.ids || []).map(Number);
      AppState.savedDomains = result.items || [];
      AppState.saveToStorage();
      RenderEngine.renderSavedLeads();
      return true;
    } catch (error) {
      console.error("Saved-lead update failed:", error);
      RenderEngine.showToast(`Could not update saved leads: ${error.message}`, "error");
      return false;
    }
  },

  // Toggle bookmark from modal
  async toggleModalBookmark() {
    const domain = AppState.currentDomain;
    if (!domain) return;
    const wasAdded = !AppState.isSaved(domain.id);
    if (!await this.updateSavedLeadState(domain.id, wasAdded)) return;
    const bookmarkBtn = document.getElementById("modal-bookmark-btn");
    bookmarkBtn.innerHTML = wasAdded
      ? '<i class="fa-solid fa-bookmark"></i> Saved'
      : '<i class="fa-regular fa-bookmark"></i> Save to My Leads';
    RenderEngine.showToast(wasAdded ? "Lead saved to workspace!" : "Lead removed from workspace");
  },

  // Copy domain name to clipboard
  async copyDomainName() {
    const domainTitle = document.getElementById("modal-domain-title");
    if (!domainTitle) return;

    try {
      await navigator.clipboard.writeText(domainTitle.textContent);
      RenderEngine.showToast("Domain name copied to clipboard!");
    } catch (err) {
      RenderEngine.showToast("Failed to copy domain", "error");
    }
  },

  // Toggle bookmark from card
  async toggleBookmark(domainId, btn) {
    const wasAdded = !AppState.isSaved(domainId);
    if (!await this.updateSavedLeadState(domainId, wasAdded)) return;
    const icon = btn.querySelector("i");
    btn.classList.toggle("saved", wasAdded);
    if (icon) icon.className = wasAdded ? "fa-solid fa-bookmark" : "fa-regular fa-bookmark";
    RenderEngine.showToast(wasAdded ? "Lead saved to workspace!" : "Lead removed from workspace");
  },

  // Export saved leads to CSV
  async exportSavedToCSV() {
    if (!AppState.savedDomains.length) {
      RenderEngine.showToast("No saved leads to export", "error");
      return;
    }
    try {
      let blob;
      if (!CONFIG.USE_MOCK_DATA) {
        const response = await MockDataService.request("/saved-leads/export.csv", { headers: { Accept: "text/csv" } });
        blob = await response.blob();
      } else {
        const headers = ["ID", "Domain", "Industry", "TLD", "Lead Score", "Registered Date", "Description"];
        const quote = value => `"${String(value ?? "").replace(/"/g, '""')}"`;
        const rows = AppState.savedDomains.map(d => [d.id, d.domain, d.industry, d.tld, d.leadScore, d.registeredDate, d.description].map(quote));
        blob = new Blob([[headers.map(quote).join(","), ...rows.map(row => row.join(","))].join("\r\n")], { type: "text/csv;charset=utf-8;" });
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `domainpulse-saved-leads-${new Date().toISOString().split("T")[0]}.csv`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      RenderEngine.showToast("CSV exported successfully!");
    } catch (error) {
      RenderEngine.showToast(`CSV export failed: ${error.message}`, "error");
    }
  },

  // Clear all saved leads
  async clearAllSaved() {
    if (!confirm("Are you sure you want to remove all saved leads? This cannot be undone.")) return;
    try {
      const result = CONFIG.USE_MOCK_DATA
        ? await (async () => { AppState.savedLeadIds = []; return { items: [], ids: [] }; })()
        : await MockDataService.clearSavedLeads();
      AppState.savedLeadIds = result.ids || [];
      AppState.savedDomains = result.items || [];
      AppState.saveToStorage();
      RenderEngine.renderSavedLeads();
      RenderEngine.showToast("All saved leads cleared");
    } catch (error) {
      RenderEngine.showToast(`Could not clear saved leads: ${error.message}`, "error");
    }
  },
};

/* ==========================================================================
   REGISTRATION TICKER — STORED RECORDS, MODE EXPLICITLY SHOWN
   ========================================================================== */
const LiveTicker = {
  domains: [],
  currentIndex: 0,
  mode: "demo",

  async init() {
    await this.refresh();
    setInterval(() => this.updateTicker(), 7000);
  },

  async refresh() {
    if (CONFIG.USE_MOCK_DATA) {
      this.domains = MOCK_DOMAINS.slice(0, 6);
      this.mode = "demo";
    } else {
      try {
        const response = await MockDataService.request("/ticker?limit=6");
        const payload = await response.json();
        this.domains = payload.items || [];
        this.mode = payload.mode || "demo";
      } catch (error) {
        this.domains = [];
        console.warn("Registration ticker is unavailable:", error);
      }
    }
    this.currentIndex = 0;
    this.updateTicker();
  },

  updateTicker() {
    const tickerEl = document.getElementById("live-ticker-text");
    if (!tickerEl) return;
    if (!this.domains.length) {
      tickerEl.textContent = "No registration records available. Configure a data source to populate this stream.";
      return;
    }
    const item = this.domains[this.currentIndex];
    const domain = document.createElement("span");
    domain.className = "ticker-domain";
    domain.textContent = item.domain;
    const industry = document.createElement("span");
    industry.className = "ticker-industry";
    industry.textContent = item.industry;
    const date = new Date(item.registeredDate);
    const formattedDate = Number.isNaN(date.getTime())
      ? "date unavailable"
      : date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
    tickerEl.replaceChildren(document.createTextNode(item.isDemo ? "Demo example (not live): " : "Imported record (not live): "));
    tickerEl.append(domain, document.createTextNode(` · registered ${formattedDate} · `), industry);
    this.currentIndex = (this.currentIndex + 1) % this.domains.length;
  },
};

/* ==========================================================================
   INITIALIZATION — APP STARTUP
   ========================================================================== */
document.addEventListener("DOMContentLoaded", async () => {
  // Initialize state from localStorage
  AppState.init();

  // Initialize UI event listeners
  UIController.init();

  // Initialize 3D tilt effects
  TiltController.initCards();

  // Initialize Three.js hero experience
  ThreeHero.init();

  // Load initial data
  RenderEngine.setLoading(true);
  try {
    const [domains, analytics, healthResponse] = await Promise.all([
      MockDataService.getDomains({ sort: "NEWEST" }),
      MockDataService.getAnalytics(),
      MockDataService.request("/health"),
    ]);
    const health = await healthResponse.json();
    AppState.allDomains = domains;
    AppState.filteredDomains = domains;
    AppState.lastResultTotal = Number(health.demoRecords || 0) + Number(health.importedRecords || 0);

    try {
      await UIController.loadSavedLeads();
    } catch (error) {
      console.warn("Saved leads could not be loaded:", error);
      RenderEngine.showToast(`Saved leads are unavailable: ${error.message}`, "error");
    }

    await RenderEngine.renderDomains(domains);
    RenderEngine.renderStats(analytics);
    RenderEngine.renderCharts(analytics);
    RenderEngine.renderSavedLeads();
    UIController.setApiStatus(health);
    RenderEngine.setLoading(false);
    await LiveTicker.init();
    console.log("DomainPulse AI initialized from the Flask API.");
  } catch (error) {
    console.error("DomainPulse AI startup failed:", error);
    UIController.setApiStatus(null, true);
    RenderEngine.setLoading(false);
    RenderEngine.showToast(`Backend unavailable: ${error.message}`, "error");
  }
});

/* ==========================================================================
   FLASK API INTEGRATION NOTES
   ==========================================================================
   Live mode is same-origin at /api. The Flask application serves the UI and
   API together, so CORS configuration is intentionally not needed. The only
   bundled records are labeled demo data and the interface never calls them
   real-time registrations.
   ========================================================================== */
