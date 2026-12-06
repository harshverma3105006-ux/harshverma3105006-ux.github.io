
document.addEventListener("DOMContentLoaded", () => {
    const searchInput = document.getElementById("blogSearch");
    const filterButtons = document.querySelectorAll(".blog-filter");
    const cards = document.querySelectorAll(".blog-card");
    const emptyState = document.getElementById("blogEmpty");
    const articleCount = document.getElementById("articleCount");
    const resetButton = document.getElementById("blogReset");
    const yearElement = document.getElementById("blogYear");

    let activeCategory = "all";

    // Current year
    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }

    // Calculate reading time from the actual article content
    async function calculateReadingTime() {
        const readingLabels = document.querySelectorAll(".reading-time");

        for (const label of readingLabels) {
            const articleFile = label.dataset.article;

            if (!articleFile) continue;

            try {
                const response = await fetch(articleFile);

                if (!response.ok) {
                    throw new Error("Article could not be loaded");
                }

                const html = await response.text();
                const documentParser = new DOMParser();
                const articleDocument = documentParser.parseFromString(
                    html,
                    "text/html"
                );

                const article = articleDocument.querySelector("article");
                const text = article
                    ? article.innerText || article.textContent
                    : articleDocument.body.textContent;

                const words = text.trim().split(/\s+/).filter(Boolean).length;
                const minutes = Math.max(1, Math.ceil(words / 200));

                label.textContent = `${minutes} min read`;
            } catch (error) {
                label.textContent = "Article";
                console.warn("Reading time unavailable:", error);
            }
        }
    }

    // Search and category filtering
    function filterArticles() {
        const query = searchInput.value.trim().toLowerCase();
        let visibleCount = 0;

        cards.forEach(card => {
            const title = (card.dataset.title || "").toLowerCase();
            const description = (card.dataset.description || "").toLowerCase();
            const categories = (card.dataset.category || "").toLowerCase();

            const matchesSearch =
                !query ||
                title.includes(query) ||
                description.includes(query) ||
                categories.includes(query);

            const matchesCategory =
                activeCategory === "all" ||
                categories.split(/\s+/).includes(activeCategory);

            const visible = matchesSearch && matchesCategory;

            card.hidden = !visible;

            if (visible) visibleCount++;
        });

        articleCount.textContent =
            `${visibleCount} ${visibleCount === 1 ? "article" : "articles"}`;

        emptyState.hidden = visibleCount !== 0;
    }

    // Search input
    searchInput.addEventListener("input", filterArticles);

    // Category buttons
    filterButtons.forEach(button => {
        button.addEventListener("click", () => {
            activeCategory = button.dataset.category;

            filterButtons.forEach(filter => {
                const selected = filter === button;
                filter.classList.toggle("active", selected);
                filter.setAttribute("aria-pressed", String(selected));
            });

            filterArticles();
        });
    });

    // Reset filters
    resetButton.addEventListener("click", () => {
        searchInput.value = "";
        activeCategory = "all";

        filterButtons.forEach(button => {
            const selected = button.dataset.category === "all";
            button.classList.toggle("active", selected);
            button.setAttribute("aria-pressed", String(selected));
        });

        filterArticles();
        searchInput.focus();
    });

    calculateReadingTime();
    filterArticles();
});
