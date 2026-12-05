(() => {
    const currentScript =
        document.currentScript ||
        document.querySelector('script[src$="js/search.js"]');
    const scriptSrc = currentScript ? currentScript.getAttribute("src") || "" : "";

    let basePath = "";
    if (scriptSrc.startsWith("/")) {
        basePath = "/";
    } else if (scriptSrc.includes("../")) {
        basePath = scriptSrc.slice(0, scriptSrc.indexOf("js/search.js"));
    }

    const INDEX_URL = `${basePath}data/search-index.json`;
    const SUGGESTIONS = ["RAGMind AI", "Project HELIX", "Python", "Blog", "Contact"];

    let indexItems = null;
    let indexPromise = null;
    let indexFailed = false;
    let activeIndex = -1;
    let lastFocused = null;

    const triggerBtn = document.getElementById("searchTrigger");
    if (!triggerBtn) return;

    const shortcutEl = triggerBtn.querySelector(".search-shortcut");
    if (shortcutEl) {
        const isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || "");
        shortcutEl.textContent = isMac ? "⌘ K" : "Ctrl K";
    }

    const overlay = document.createElement("div");
    overlay.className = "search-overlay";
    overlay.id = "searchDialog";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "searchDialogTitle");
    overlay.hidden = true;

    overlay.innerHTML = `
        <div class="search-dialog">
            <h2 id="searchDialogTitle" class="sr-only">Global Site Search</h2>
            <div class="search-header">
                <span class="search-icon" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="11" cy="11" r="8"></circle>
                        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                    </svg>
                </span>
                <input
                    id="searchInput"
                    class="search-input"
                    type="text"
                    role="combobox"
                    aria-autocomplete="list"
                    aria-expanded="true"
                    aria-controls="searchResults"
                    aria-label="Search projects, skills, blog articles, and sections"
                    placeholder="Search projects, skills, blog, sections..."
                    autocomplete="off"
                    spellcheck="false"
                >
                <button type="button" id="searchClear" class="search-clear" aria-label="Clear search query" hidden>
                    Clear
                </button>
                <button type="button" id="searchClose" class="search-close" aria-label="Close search">
                    Esc
                </button>
            </div>
            <div id="searchNotice" class="search-notice" hidden></div>
            <div id="searchLive" class="sr-only" role="status" aria-live="polite"></div>
            <div id="searchResults" class="search-results" role="listbox" aria-label="Search results"></div>
            <div class="search-footer">
                <span><kbd>↑</kbd> <kbd>↓</kbd> Navigate</span>
                <span><kbd>Enter</kbd> Open</span>
                <span><kbd>Esc</kbd> Close</span>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);

    const dialogEl = overlay.querySelector(".search-dialog");
    const searchInput = document.getElementById("searchInput");
    const searchClear = document.getElementById("searchClear");
    const searchClose = document.getElementById("searchClose");
    const searchNotice = document.getElementById("searchNotice");
    const searchLive = document.getElementById("searchLive");
    const searchResults = document.getElementById("searchResults");

    const buildDomFallback = () => [
        {
            id: "fallback-projects",
            title: "Projects — Selected Work",
            category: "Section",
            description: "RAGMind AI, Project HELIX, and Network Intrusion Detection.",
            keywords: ["RAGMind AI", "Project HELIX", "Network Intrusion Detection"],
            url: "index.html#projects"
        },
        {
            id: "fallback-blog",
            title: "How I Built My First RAG Application — Lessons from RAGMind-AI",
            category: "Blog",
            description: "Technical article on RAG architecture and building RAGMind-AI.",
            keywords: ["RAG", "Blog", "Article"],
            url: "blog/ragmind-ai-first-rag-application.html"
        },
        {
            id: "fallback-skills",
            title: "Technical Stack",
            category: "Section",
            description: "AI & Machine Learning, Development, and Data & Infrastructure.",
            keywords: ["Python", "FastAPI", "ChromaDB", "Skills"],
            url: "index.html#skills"
        },
        {
            id: "fallback-contact",
            title: "Contact — Let's Connect",
            category: "Contact",
            description: "Email, GitHub, and LinkedIn links.",
            keywords: ["Email", "GitHub", "LinkedIn", "Contact"],
            url: "index.html#contact"
        }
    ];

    const ensureIndex = () => {
        if (indexItems) return Promise.resolve(indexItems);
        if (indexPromise) return indexPromise;

        indexPromise = fetch(INDEX_URL, { headers: { Accept: "application/json" } })
            .then((response) => {
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }
                return response.json();
            })
            .then((data) => {
                if (!Array.isArray(data)) {
                    throw new Error("Invalid search index format");
                }
                indexItems = data;
                indexFailed = false;
                searchNotice.hidden = true;
                return indexItems;
            })
            .catch(() => {
                indexFailed = true;
                indexItems = buildDomFallback();
                searchNotice.textContent = "Search index could not be loaded. Showing core navigation links.";
                searchNotice.hidden = false;
                return indexItems;
            });

        return indexPromise;
    };

    const isOnIndexPage = () => {
        const path = window.location.pathname;
        return path === "/" || path.endsWith("/index.html") || path.endsWith("\\index.html");
    };

    const resolveItemUrl = (item) => {
        const rawUrl = item.url || "index.html";
        if (/^(https?:|mailto:)/i.test(rawUrl)) {
            return rawUrl;
        }
        if (isOnIndexPage() && rawUrl.startsWith("index.html#")) {
            return rawUrl.slice("index.html".length);
        }
        return `${basePath}${rawUrl}`;
    };

    const scoreItems = (items, query) => {
        const trimmed = query.trim().toLowerCase();
        if (!trimmed) {
            return items.slice(0, 8);
        }

        const tokens = trimmed.split(/\s+/).filter(Boolean);
        const scored = [];

        items.forEach((item, idx) => {
            const title = (item.title || "").toLowerCase();
            const category = (item.category || "").toLowerCase();
            const description = (item.description || "").toLowerCase();
            const keywords = Array.isArray(item.keywords)
                ? item.keywords.join(" ").toLowerCase()
                : "";

            const matchesAll = tokens.every(
                (token) =>
                    title.includes(token) ||
                    category.includes(token) ||
                    description.includes(token) ||
                    keywords.includes(token)
            );

            if (!matchesAll) return;

            let score = 0;
            if (title === trimmed) score += 120;
            else if (title.startsWith(trimmed)) score += 70;
            else if (title.includes(trimmed)) score += 40;

            tokens.forEach((token) => {
                if (title.includes(token)) score += 25;
                if (keywords.includes(token)) score += 15;
                if (category.includes(token)) score += 10;
                if (description.includes(token)) score += 5;
            });

            scored.push({ item, score, idx });
        });

        scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
        return scored.map((entry) => entry.item);
    };

    const setActiveResult = (newIndex) => {
        const options = Array.from(searchResults.querySelectorAll(".search-result"));
        if (!options.length) {
            activeIndex = -1;
            searchInput.removeAttribute("aria-activedescendant");
            return;
        }

        const clamped = ((newIndex % options.length) + options.length) % options.length;
        activeIndex = clamped;

        options.forEach((option, index) => {
            const isSelected = index === clamped;
            option.classList.toggle("is-active", isSelected);
            option.setAttribute("aria-selected", String(isSelected));
            if (isSelected) {
                searchInput.setAttribute("aria-activedescendant", option.id);
                option.scrollIntoView({ block: "nearest" });
            }
        });
    };

    const handleResultActivation = (event, item, resolvedHref) => {
        if (resolvedHref.startsWith("#")) {
            event.preventDefault();
            const targetId = resolvedHref.slice(1);
            const targetEl = document.getElementById(targetId);
            closeSearch({ restoreFocus: false });

            const navLinks = document.getElementById("navLinks");
            const menuToggle = document.getElementById("menuToggle");
            if (navLinks && navLinks.classList.contains("active")) {
                navLinks.classList.remove("active");
                if (menuToggle) menuToggle.setAttribute("aria-expanded", "false");
            }

            if (targetEl) {
                if (window.location.hash !== resolvedHref) {
                    history.pushState(null, "", resolvedHref);
                }
                targetEl.scrollIntoView({ behavior: "smooth" });
            }
            return;
        }

        if (!item.external) {
            closeSearch({ restoreFocus: false });
        }
    };

    const renderEmptyState = (query) => {
        const emptyWrap = document.createElement("div");
        emptyWrap.className = "search-empty";

        const heading = document.createElement("p");
        heading.className = "search-empty-title";
        heading.textContent = `No results found for "${query.trim()}"`;

        const hint = document.createElement("p");
        hint.className = "search-empty-hint";
        hint.textContent = "Try searching for a project, skill, or topic:";

        const chips = document.createElement("div");
        chips.className = "search-suggestions";

        SUGGESTIONS.forEach((term) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "search-suggestion-chip";
            btn.textContent = term;
            btn.addEventListener("click", () => {
                searchInput.value = term;
                updateSearch();
                searchInput.focus();
            });
            chips.appendChild(btn);
        });

        emptyWrap.append(heading, hint, chips);
        searchResults.appendChild(emptyWrap);
        searchInput.removeAttribute("aria-activedescendant");
        searchLive.textContent = `No results found for ${query.trim()}`;
    };

    const renderResults = (results, query) => {
        searchResults.textContent = "";
        activeIndex = -1;

        if (!results.length) {
            renderEmptyState(query);
            return;
        }

        const label = document.createElement("div");
        label.className = "search-results-label";
        label.textContent = query.trim()
            ? `${results.length} result${results.length === 1 ? "" : "s"}`
            : "Quick navigation";
        searchResults.appendChild(label);

        results.forEach((item, index) => {
            const resolvedHref = resolveItemUrl(item);
            const link = document.createElement("a");
            link.className = "search-result";
            link.id = `search-option-${index}`;
            link.setAttribute("role", "option");
            link.setAttribute("aria-selected", "false");
            link.href = resolvedHref;

            if (item.external) {
                link.target = "_blank";
                link.rel = "noopener noreferrer";
            }

            const top = document.createElement("div");
            top.className = "search-result-top";

            const title = document.createElement("span");
            title.className = "search-result-title";
            title.textContent = item.title;

            const badge = document.createElement("span");
            badge.className = "search-result-category";
            badge.textContent = item.category;

            top.append(title, badge);

            const desc = document.createElement("p");
            desc.className = "search-result-desc";
            desc.textContent = item.description;

            link.append(top, desc);

            link.addEventListener("mouseenter", () => setActiveResult(index));
            link.addEventListener("click", (event) => handleResultActivation(event, item, resolvedHref));

            searchResults.appendChild(link);
        });

        setActiveResult(0);
        searchLive.textContent = query.trim()
            ? `${results.length} result${results.length === 1 ? "" : "s"} found`
            : `Showing ${results.length} quick navigation items`;
    };

    const updateSearch = () => {
        const query = searchInput.value;
        searchClear.hidden = query.length === 0;
        const items = indexItems || buildDomFallback();
        const matches = scoreItems(items, query);
        renderResults(matches, query);
    };

    const isOpen = () => !overlay.hidden;

    const openSearch = async () => {
        if (isOpen()) {
            searchInput.focus();
            return;
        }

        lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : triggerBtn;

        const navLinks = document.getElementById("navLinks");
        const menuToggle = document.getElementById("menuToggle");
        if (navLinks && navLinks.classList.contains("active")) {
            navLinks.classList.remove("active");
            if (menuToggle) menuToggle.setAttribute("aria-expanded", "false");
        }

        overlay.hidden = false;
        document.body.classList.add("search-open");
        triggerBtn.setAttribute("aria-expanded", "true");
        searchInput.focus();

        if (!indexItems) {
            searchResults.textContent = "";
            const loading = document.createElement("p");
            loading.className = "search-loading";
            loading.textContent = "Loading search index...";
            searchResults.appendChild(loading);
            await ensureIndex();
        }

        if (indexFailed) {
            searchNotice.hidden = false;
        }

        updateSearch();
    };

    const closeSearch = ({ restoreFocus = true } = {}) => {
        if (!isOpen()) return;
        overlay.hidden = true;
        document.body.classList.remove("search-open");
        triggerBtn.setAttribute("aria-expanded", "false");
        searchInput.removeAttribute("aria-activedescendant");

        if (restoreFocus && lastFocused && typeof lastFocused.focus === "function") {
            lastFocused.focus();
        }
    };

    const getFocusableElements = () =>
        Array.from(
            dialogEl.querySelectorAll(
                'a[href]:not([hidden]), button:not([disabled]):not([hidden]), input:not([disabled]):not([hidden])'
            )
        ).filter((el) => el.offsetParent !== null);

    triggerBtn.addEventListener("pointerenter", ensureIndex, { once: true });
    triggerBtn.addEventListener("focus", ensureIndex, { once: true });
    triggerBtn.addEventListener("click", openSearch);

    searchClose.addEventListener("click", () => closeSearch());

    searchClear.addEventListener("click", () => {
        searchInput.value = "";
        updateSearch();
        searchInput.focus();
    });

    searchInput.addEventListener("input", updateSearch);

    overlay.addEventListener("click", (event) => {
        if (event.target === overlay) {
            closeSearch();
        }
    });

    dialogEl.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            closeSearch();
            return;
        }

        if (event.key === "ArrowDown") {
            const options = searchResults.querySelectorAll(".search-result");
            if (options.length) {
                event.preventDefault();
                setActiveResult(activeIndex + 1);
            }
            return;
        }

        if (event.key === "ArrowUp") {
            const options = searchResults.querySelectorAll(".search-result");
            if (options.length) {
                event.preventDefault();
                setActiveResult(activeIndex - 1);
            }
            return;
        }

        if (event.key === "Enter" && document.activeElement === searchInput) {
            const options = searchResults.querySelectorAll(".search-result");
            if (options.length && activeIndex >= 0 && options[activeIndex]) {
                event.preventDefault();
                options[activeIndex].click();
            }
            return;
        }

        if (event.key === "Tab") {
            const focusables = getFocusableElements();
            if (!focusables.length) return;
            const first = focusables[0];
            const last = focusables[focusables.length - 1];

            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        }
    });

    document.addEventListener("keydown", (event) => {
        const isShortcut =
            (event.ctrlKey || event.metaKey) &&
            !event.altKey &&
            event.key.toLowerCase() === "k";

        if (!isShortcut) return;

        const target = event.target;
        const isEditable =
            target &&
            target !== searchInput &&
            (target.tagName === "INPUT" ||
                target.tagName === "TEXTAREA" ||
                target.tagName === "SELECT" ||
                target.isContentEditable);

        if (isEditable) return;

        event.preventDefault();
        if (isOpen()) {
            closeSearch();
        } else {
            openSearch();
        }
    });
})();
