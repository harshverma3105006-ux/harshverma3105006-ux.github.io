
(() => {
    const form = document.getElementById("terminalForm");
    const input = document.getElementById("terminalInput");
    const historyOutput = document.getElementById("terminalHistory");
    const terminalBody = document.getElementById("terminalBody");

    if (!form || !input || !historyOutput) return;

    const commandHistory = [];
    let historyIndex = 0;

    const commands = {
        help: () => [
            "Available commands:",
            "about       - About Harsh",
            "skills      - Technical skills",
            "projects    - Featured projects",
            "education   - Education details",
            "contact     - Contact information",
            "whoami      - User identity",
            "clear       - Clear terminal",
            "help        - Show available commands"
        ],

        about: () => [
            "Harsh Verma",
            "B.Tech Computer Science student",
            "Focused on AI, Machine Learning and Generative AI.",
            "Building practical intelligent systems."
        ],

        skills: () => [
            "TECHNICAL SKILLS",
            "Python | Machine Learning | Deep Learning",
            "Generative AI | RAG | NLP",
            "FastAPI | HTML | CSS | JavaScript",
            "SQL | MongoDB | ChromaDB | FAISS | Git"
        ],

        projects: () => [
            "FEATURED PROJECTS",
            "1. RAGMind AI - Document-based RAG application",
            "2. Project HELIX - AI workflows and automation",
            "3. Network Intrusion Detection - ML security project"
        ],

        education: () => [
            "EDUCATION",
            "B.Tech - Computer Science (AI/ML)",
            "B.N. College of Engineering & Technology",
            "2023 - 2027"
        ],

        contact: () => [
            "CONTACT INFORMATION",
            "Email: harsh2304311530017@gmail.com",
            "GitHub: github.com/harshverma3105006-ux",
            "LinkedIn: linkedin.com/in/harsh-verma-4930ab330"
        ],

        whoami: () => [
            "harsh@ai-lab",
            "AI/ML Engineer in progress.",
            "Building intelligent systems."
        ]
    };

    const availableCommands = [...Object.keys(commands), "clear"];

    function addLine(text, className = "") {
        const line = document.createElement("p");
        line.textContent = text;

        if (className) {
            line.className = className;
        }

        historyOutput.appendChild(line);
    }

    function scrollToBottom() {
        if (terminalBody) {
            terminalBody.scrollTop = terminalBody.scrollHeight;
        }
    }

    function clearTerminal() {
        historyOutput.innerHTML = "";
        scrollToBottom();
    }

    function executeCommand(rawCommand) {
        const command = rawCommand.trim().toLowerCase();

        if (!command) return;

        addLine("$ " + rawCommand);

        if (command === "clear") {
            clearTerminal();
            return;
        }

        if (commands[command]) {
            commands[command]().forEach(line => {
                addLine(line, "terminal-output");
            });
        } else {
            addLine(
                `Command not found: ${command}. Type 'help' to see available commands.`,
                "terminal-output"
            );
        }

        scrollToBottom();
    }

    // Command execution
    form.addEventListener("submit", (event) => {
        event.preventDefault();

        const value = input.value.trim();

        if (!value) return;

        if (commandHistory[commandHistory.length - 1] !== value) {
            commandHistory.push(value);
        }

        historyIndex = commandHistory.length;

        executeCommand(value);
        input.value = "";
    });

    // Keyboard shortcuts and command history
    input.addEventListener("keydown", (event) => {

        // Previous command
        if (event.key === "ArrowUp") {
            event.preventDefault();

            if (historyIndex > 0) {
                historyIndex--;
                input.value = commandHistory[historyIndex];
            }
        }

        // Next command
        if (event.key === "ArrowDown") {
            event.preventDefault();

            if (historyIndex < commandHistory.length - 1) {
                historyIndex++;
                input.value = commandHistory[historyIndex];
            } else {
                historyIndex = commandHistory.length;
                input.value = "";
            }
        }

        // Tab autocomplete
        if (event.key === "Tab") {
            event.preventDefault();

            const query = input.value.trim().toLowerCase();

            if (!query) return;

            const matches = availableCommands.filter(command =>
                command.startsWith(query)
            );

            if (matches.length === 1) {
                input.value = matches[0];
            } else if (matches.length > 1) {
                addLine("Suggestions: " + matches.join(", "), "terminal-output");
                scrollToBottom();
            }
        }

        // Ctrl + L clears terminal
        if (event.ctrlKey && event.key.toLowerCase() === "l") {
            event.preventDefault();
            clearTerminal();
        }
    });

    // Focus terminal input when terminal is clicked
    if (terminalBody) {
        terminalBody.addEventListener("click", () => {
            input.focus();
        });
    }

})();
