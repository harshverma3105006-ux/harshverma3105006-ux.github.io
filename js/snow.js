
(() => {
    const canvas = document.createElement("canvas");
    canvas.id = "snowCanvas";
    canvas.setAttribute("aria-hidden", "true");

    Object.assign(canvas.style, {
        position: "fixed",
        inset: "0",
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: "1500"
    });

    document.body.appendChild(canvas);

    const ctx = canvas.getContext("2d");

    let width, height;
    let flakes = [];
    let lastTime = 0;
    let wind = 0;
    let targetWind = 0;

    const isMobile = window.innerWidth < 768;
    const flakeCount = isMobile ? 45 : 90;

    function createFlake(randomY = true) {
        return {
            x: Math.random() * width,
            y: randomY ? Math.random() * height : -10,
            radius: Math.random() * 2.2 + 0.5,
            speed: Math.random() * 1.4 + 0.4,
            drift: Math.random() * 0.5 - 0.25,
            opacity: Math.random() * 0.5 + 0.3,
            sway: Math.random() * 0.03 + 0.005,
            phase: Math.random() * Math.PI * 2
        };
    }

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        width = window.innerWidth;
        height = window.innerHeight;

        canvas.width = width * dpr;
        canvas.height = height * dpr;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        flakes = Array.from(
            { length: flakeCount },
            () => createFlake()
        );
    }

    function animate(time = 0) {
        const delta = Math.min((time - lastTime) / 16.67 || 1, 2);
        lastTime = time;

        ctx.clearRect(0, 0, width, height);

        if (Math.random() < 0.003) {
            targetWind = Math.random() * 0.8 - 0.4;
        }

        wind += (targetWind - wind) * 0.002;

        flakes.forEach(flake => {
            flake.phase += flake.sway * delta;

            flake.y += flake.speed * delta;
            flake.x += (flake.drift + wind +
                Math.sin(flake.phase) * 0.35) * delta;

            if (flake.y > height + 10) {
                Object.assign(flake, createFlake(false));
            }

            if (flake.x > width + 10) flake.x = -10;
            if (flake.x < -10) flake.x = width + 10;

            ctx.beginPath();
            ctx.arc(
                flake.x,
                flake.y,
                flake.radius,
                0,
                Math.PI * 2
            );

            ctx.fillStyle = `rgba(255,255,255,${flake.opacity})`;
            ctx.fill();
        });

        requestAnimationFrame(animate);
    }

    window.addEventListener("resize", resize);

    resize();
    requestAnimationFrame(animate);
})();
