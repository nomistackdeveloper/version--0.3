/* ==========================================================================
   OryoHub Hub Controller (assets/js/hub.js)
   Handles search, category filtering, ARIA tab states, and tool card rendering.
   ========================================================================== */

(function () {
    "use strict";

    let currentCategory = "all";
    let currentQuery = "";

    const toolsGrid = document.getElementById("toolsGrid");
    const noResults = document.getElementById("noResults");
    const searchInput = document.getElementById("searchInput");
    const clearSearchBtn = document.getElementById("clearSearchBtn");
    const toolCountLabel = document.getElementById("toolCountLabel");

    function getToolsList() {
        if (Array.isArray(window.ORYOHUB_TOOLS)) {
            return window.ORYOHUB_TOOLS;
        }
        if (Array.isArray(window.TOOLS)) {
            return window.TOOLS;
        }
        return [];
    }

    function escapeHtml(value) {
        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function getIconSvg(iconName) {
        switch (iconName) {
            case "heart-pulse":
                return '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"></path><path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"></path></svg>';
            case "calendar":
                return '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>';
            case "landmark":
                return '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="3" y1="22" x2="21" y2="22"></line><line x1="6" y1="18" x2="6" y2="11"></line><line x1="10" y1="18" x2="10" y2="11"></line><line x1="14" y1="18" x2="14" y2="11"></line><line x1="18" y1="18" x2="18" y2="11"></line><polygon points="12 2 20 7 4 7"></polygon></svg>';
            case "wallet":
                return '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"></path><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"></path><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"></path></svg>';
            case "file-text":
                return '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>';
            case "arrow-left-right":
                return '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m17 2 4 4-4 4"></path><path d="M3 6h18"></path><path d="m7 22-4-4 4-4"></path><path d="M21 18H3"></path></svg>';
            case "ruler":
                return '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"></path><path d="m14.5 12.5 2-2"></path><path d="m11.5 9.5 2-2"></path><path d="m8.5 6.5 2-2"></path><path d="m17.5 15.5 2-2"></path></svg>';
            case "key-round":
                return '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="7.5" cy="15.5" r="5.5"></circle><path d="m21 2-9.6 9.6"></path><path d="m15.5 7.5 3 3L22 7l-3-3"></path></svg>';
            case "sparkles":
                return '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"></path></svg>';
            case "qr-code":
                return '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>';
            case "receipt":
                return '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1-2-1Z"></path><path d="M8 7h8"></path><path d="M8 11h8"></path><path d="M8 15h5"></path></svg>';
            case "file-search":
                return '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h7"></path><polyline points="14 2 14 8 20 8"></polyline><circle cx="17.5" cy="17.5" r="2.5"></circle><path d="m20 20 1.5 1.5"></path></svg>';
            case "spell-check":
                return '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 16 6-12 6 12"></path><path d="M8 12h8"></path><path d="m16 20 2 2 4-4"></path></svg>';
            case "gauge":
                return '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m12 14 4-4"></path><path d="M3.34 19a10 10 0 1 1 17.32 0"></path></svg>';
            case "youtube":
            case "video":
                return '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>';
            case "table":
                return '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"></rect><path d="M3 9h18"></path><path d="M3 15h18"></path><path d="M9 3v18"></path><path d="M15 3v18"></path></svg>';
            case "file-user":
                return '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><circle cx="12" cy="13" r="2"></circle><path d="M15 18a3 3 0 0 0-6 0"></path></svg>';
            case "wand-2":
                return '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m15 4-1 1 4 4 1-1a2.12 2.12 0 1 0-3-3Z"></path><path d="m13 6-9.5 9.5a2.12 2.12 0 1 0 3 3L16 9"></path></svg>';
            case "image":
            case "image-down":
            case "file-image":
            default:
                return '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="9" cy="9" r="2"></circle><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"></path></svg>';
        }
    }

    function getBadgeStyle(colorStr) {
        const str = String(colorStr || "");
        if (str.includes("rose")) return "background:#ffe4e6;color:#be123c;";
        if (str.includes("blue")) return "background:#dbeafe;color:#1d4ed8;";
        if (str.includes("emerald")) return "background:#d1fae5;color:#047857;";
        if (str.includes("teal")) return "background:#ccfbf1;color:#0f766e;";
        if (str.includes("sky")) return "background:#e0f2fe;color:#0369a1;";
        if (str.includes("green")) return "background:#dcfce7;color:#15803d;";
        if (str.includes("indigo")) return "background:#e0e7ff;color:#4338ca;";
        if (str.includes("purple")) return "background:#f3e8ff;color:#7e22ce;";
        if (str.includes("fuchsia")) return "background:#fae8ff;color:#a21caf;";
        if (str.includes("cyan")) return "background:#cffafe;color:#0e7490;";
        if (str.includes("amber")) return "background:#fef3c7;color:#b45309;";
        if (str.includes("lime")) return "background:#ecfccb;color:#4d7c0f;";
        if (str.includes("red")) return "background:#fee2e2;color:#b91c1c;";
        if (str.includes("violet")) return "background:#ede9fe;color:#6d28d9;";
        if (str.includes("pink")) return "background:#fce7f3;color:#be185d;";
        if (str.includes("orange")) return "background:#ffedd5;color:#c2410c;";
        return "background:#eef2ff;color:#4338ca;";
    }

    function renderToolCard(tool) {
        const name = escapeHtml(tool.name);
        const categoryLabel = escapeHtml(tool.categoryLabel || tool.category || "Tool");
        const desc = escapeHtml(tool.desc);
        const url = escapeHtml(tool.url);
        const iconSvg = getIconSvg(tool.icon);
        const iconStyle = getBadgeStyle(tool.color);

        return `
            <a href="${url}" class="tool-card">
                <div>
                    <div class="tool-card-top">
                        <div class="tool-icon-box" style="${iconStyle}">
                            ${iconSvg}
                        </div>
                        <span class="tool-cat-pill">${categoryLabel}</span>
                    </div>
                    <h3 class="tool-title">${name}</h3>
                    <p class="tool-desc">${desc}</p>
                </div>

                <div class="tool-card-footer">
                    <span>Open Tool</span>
                    <svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                        <line x1="5" y1="12" x2="19" y2="12"></line>
                        <polyline points="12 5 19 12 12 19"></polyline>
                    </svg>
                </div>
            </a>
        `;
    }

    function renderTools() {
        const tools = getToolsList();
        const q = currentQuery.toLowerCase().trim();

        const filtered = tools.filter((tool) => {
            const matchesCat = currentCategory === "all" || tool.category === currentCategory;
            const haystack = [
                tool.name,
                tool.desc,
                tool.tags,
                tool.category,
                tool.categoryLabel
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();

            const matchesSearch = !q || haystack.includes(q);
            return matchesCat && matchesSearch;
        });

        if (toolCountLabel) {
            toolCountLabel.textContent = `Showing ${filtered.length} tool${filtered.length === 1 ? "" : "s"}`;
        }

        if (!toolsGrid) return;

        if (filtered.length === 0) {
            toolsGrid.innerHTML = "";
            if (noResults) noResults.classList.remove("hidden");
            return;
        }

        if (noResults) noResults.classList.add("hidden");
        toolsGrid.innerHTML = filtered.map(renderToolCard).join("");
    }

    function filterCategory(cat) {
        currentCategory = cat || "all";
        let activeTabId = "tab-all";

        document.querySelectorAll(".cat-btn").forEach((btn) => {
            const isSelected = btn.dataset.cat === currentCategory;
            btn.classList.toggle("active", isSelected);
            btn.setAttribute("aria-selected", String(isSelected));
            if (isSelected && btn.id) {
                activeTabId = btn.id;
            }
        });

        if (toolsGrid) {
            toolsGrid.setAttribute("aria-labelledby", activeTabId);
        }

        renderTools();
    }

    function clearSearch() {
        if (searchInput) {
            searchInput.value = "";
        }
        currentQuery = "";
        if (clearSearchBtn) {
            clearSearchBtn.classList.add("hidden");
        }
        filterCategory("all");
    }

    function initEvents() {
        if (searchInput) {
            searchInput.addEventListener("input", (e) => {
                currentQuery = e.target.value;
                if (clearSearchBtn) {
                    clearSearchBtn.classList.toggle("hidden", currentQuery.length === 0);
                }
                renderTools();
            });
        }

        document.addEventListener("keydown", (e) => {
            const tag = document.activeElement ? document.activeElement.tagName : "";
            const isTyping = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
            if (e.key === "/" && !isTyping && searchInput) {
                e.preventDefault();
                searchInput.focus();
            }
        });

        const yearEl = document.getElementById("year");
        if (yearEl) {
            yearEl.textContent = String(new Date().getFullYear());
        }
    }

    window.filterCategory = filterCategory;
    window.clearSearch = clearSearch;
    window.renderOryoHubTools = renderTools;

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => {
            initEvents();
            renderTools();
        });
    } else {
        initEvents();
        renderTools();
    }
})();
