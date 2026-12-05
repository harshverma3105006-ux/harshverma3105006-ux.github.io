(() => {
    const filterGroup = document.getElementById("projectFilters");
    const projectsGrid = document.getElementById("projectsGrid");
    const statusEl = document.getElementById("projectsFilterStatus");
    const resetBtn = document.getElementById("projectsResetBtn");
    const emptyState = document.getElementById("projectsEmptyState");
    const emptyResetBtn = document.getElementById("projectsEmptyReset");

    if (!filterGroup || !projectsGrid) return;

    const filterButtons = Array.from(filterGroup.querySelectorAll("[data-filter]"));
    const cards = Array.from(projectsGrid.querySelectorAll(".project-card"));

    if (!filterButtons.length || !cards.length) return;

    const getCardCategories = (card) =>
        (card.dataset.categories || "")
            .trim()
            .toLowerCase()
            .split(/\s+/)
            .filter(Boolean);

    const getFilterLabel = (btn) => {
        const clone = btn.cloneNode(true);
        clone.querySelectorAll(".filter-count").forEach((el) => el.remove());
        return clone.textContent.trim();
    };

    const syncFilterCounts = () => {
        filterButtons.forEach((btn) => {
            const countEl = btn.querySelector(".filter-count");
            if (!countEl) return;
            const filter = btn.dataset.filter || "all";
            const count =
                filter === "all"
                    ? cards.length
                    : cards.filter((card) => getCardCategories(card).includes(filter)).length;
            countEl.textContent = String(count);
        });
    };

    const applyFilter = (selectedFilter, { animate = true } = {}) => {
        const filter = (selectedFilter || "all").toLowerCase();
        let visibleCount = 0;

        cards.forEach((card) => {
            const categories = getCardCategories(card);
            const matches = filter === "all" || categories.includes(filter);

            card.classList.remove("is-entering");

            if (matches) {
                card.hidden = false;
                if (animate) {
                    void card.offsetWidth;
                    card.classList.add("is-entering");
                }
                visibleCount += 1;
            } else {
                card.hidden = true;
            }
        });

        let activeButton = null;
        filterButtons.forEach((btn) => {
            const isMatch = (btn.dataset.filter || "").toLowerCase() === filter;
            btn.classList.toggle("is-active", isMatch);
            btn.setAttribute("aria-pressed", String(isMatch));
            if (isMatch) activeButton = btn;
        });

        if (resetBtn) {
            resetBtn.hidden = filter === "all";
        }

        if (emptyState) {
            emptyState.hidden = visibleCount > 0;
        }

        projectsGrid.hidden = visibleCount === 0;

        if (statusEl) {
            if (visibleCount === 0) {
                statusEl.textContent = "No projects match this category";
            } else if (filter === "all") {
                statusEl.textContent = `Showing all ${cards.length} projects`;
            } else {
                const label = activeButton ? getFilterLabel(activeButton) : filter;
                statusEl.textContent = `Showing ${visibleCount} of ${cards.length} projects in ${label}`;
            }
        }
    };

    const resetFilter = () => {
        applyFilter("all");
        const allBtn = filterButtons.find((btn) => btn.dataset.filter === "all");
        if (allBtn) allBtn.focus();
    };

    filterButtons.forEach((btn, index) => {
        btn.addEventListener("click", () => {
            applyFilter(btn.dataset.filter || "all");
        });

        btn.addEventListener("keydown", (event) => {
            let nextIndex = -1;
            if (event.key === "ArrowRight") {
                nextIndex = (index + 1) % filterButtons.length;
            } else if (event.key === "ArrowLeft") {
                nextIndex = (index - 1 + filterButtons.length) % filterButtons.length;
            } else if (event.key === "Home") {
                nextIndex = 0;
            } else if (event.key === "End") {
                nextIndex = filterButtons.length - 1;
            }

            if (nextIndex >= 0) {
                event.preventDefault();
                filterButtons[nextIndex].focus();
            }
        });
    });

    if (resetBtn) {
        resetBtn.addEventListener("click", resetFilter);
    }

    if (emptyResetBtn) {
        emptyResetBtn.addEventListener("click", resetFilter);
    }

    syncFilterCounts();
    applyFilter("all", { animate: false });
})();
