

(() => {
    "use strict";

    const button = document.getElementById("themeToggle");
    const icon = document.getElementById("themeIcon");
    const label = document.getElementById("themeLabel");

    if (!button || !icon || !label) {
        console.warn("Theme toggle elements not found.");
        return;
    }

    const STORAGE_KEY = "harsh-portfolio-theme";

    function getSavedTheme() {
        try {
            const savedTheme = localStorage.getItem(STORAGE_KEY);

            return savedTheme === "light" ? "light" : "dark";
        } catch {
            return "dark";
        }
    }

    function applyTheme(theme, save = true) {
        const selectedTheme = theme === "light" ? "light" : "dark";

        document.documentElement.dataset.theme = selectedTheme;

        const isDark = selectedTheme === "dark";

        icon.textContent = isDark ? "☀" : "☾";
        label.textContent = isDark ? "Light" : "Dark";

        button.setAttribute(
            "aria-label",
            isDark ? "Switch to light theme" : "Switch to dark theme"
        );

        button.setAttribute(
            "title",
            isDark ? "Switch to light theme" : "Switch to dark theme"
        );

        if (save) {
            try {
                localStorage.setItem(STORAGE_KEY, selectedTheme);
            } catch {
                // Theme works even if browser storage is unavailable.
            }
        }
    }

    // Load saved theme when the page opens.
    applyTheme(getSavedTheme(), false);

    // Toggle theme on button click.
    button.addEventListener("click", () => {
        const currentTheme = document.documentElement.dataset.theme;

        const nextTheme = currentTheme === "dark" ? "light" : "dark";

        applyTheme(nextTheme);
    });

})();
