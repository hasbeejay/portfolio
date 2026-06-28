/* -------------------------------------------------------------
 * Haseeb Jalil – Developer Portfolio Core Script
 * Three.js 3D Core, GSAP ScrollTriggers, Theme Switcher & Glows
 * ------------------------------------------------------------- */

// ── Register GSAP plugins immediately (before DOMContentLoaded)
if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);
}

document.addEventListener('DOMContentLoaded', () => {

    const htmlEl = document.documentElement;

    // ============================================================
    // 1.  THREE.JS – 3D SCENE (must be first so materials exist)
    // ============================================================
    const canvasContainer = document.getElementById('canvas-container');

    let scene, camera, renderer;
    let coreMesh, innerMesh, starField;
    let coreMaterial, innerMaterial, starMaterial;
    let resizeRaf = null;
    let animationFrameId = null;

    if (canvasContainer && typeof THREE !== 'undefined') {
        scene = new THREE.Scene();

        camera = new THREE.PerspectiveCamera(
            65,
            canvasContainer.clientWidth / canvasContainer.clientHeight,
            0.1,
            100
        );
        camera.position.z = 8;

        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(canvasContainer.clientWidth, canvasContainer.clientHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
        canvasContainer.appendChild(renderer.domElement);

        // — Torus Knot core (wireframe)
        const torusGeom = new THREE.TorusKnotGeometry(1.6, 0.45, 120, 16);
        coreMaterial = new THREE.MeshBasicMaterial({
            color: 0x8B5CF6,
            wireframe: true,
            transparent: true,
            opacity: 0.35
        });
        coreMesh = new THREE.Mesh(torusGeom, coreMaterial);
        scene.add(coreMesh);

        // — Inner dodecahedron
        const innerGeom = new THREE.DodecahedronGeometry(0.8, 1);
        innerMaterial = new THREE.MeshBasicMaterial({
            color: 0x3B82F6,
            wireframe: true,
            transparent: true,
            opacity: 0.20
        });
        innerMesh = new THREE.Mesh(innerGeom, innerMaterial);
        scene.add(innerMesh);

        // — Star-field particles
        const particleCount = 200;
        const starGeom = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        for (let i = 0; i < particleCount * 3; i += 3) {
            positions[i]     = (Math.random() - 0.5) * 12;
            positions[i + 1] = (Math.random() - 0.5) * 12;
            positions[i + 2] = (Math.random() - 0.5) * 12;
        }
        starGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        starMaterial = new THREE.PointsMaterial({
            color: 0xffffff,
            size: 0.045,
            transparent: true,
            opacity: 0.6
        });
        starField = new THREE.Points(starGeom, starMaterial);
        scene.add(starField);

        // — Mouse parallax
        let mouseX = 0, mouseY = 0, targetX = 0, targetY = 0;
        window.addEventListener('pointermove', e => {
            mouseX = (e.clientX - window.innerWidth / 2) / 100;
            mouseY = (e.clientY - window.innerHeight / 2) / 100;
        }, { passive: true });

        // — Resize (throttled to one frame at a time)
        window.addEventListener('resize', () => {
            if (resizeRaf) return;
            resizeRaf = requestAnimationFrame(() => {
                resizeRaf = null;
                const width = canvasContainer.clientWidth || window.innerWidth;
                const height = canvasContainer.clientHeight || window.innerHeight;
                camera.aspect = width / height;
                camera.updateProjectionMatrix();
                renderer.setSize(width, height);
            });
        }, { passive: true });

        // — Render loop
        const clock = new THREE.Clock();
        const animate = () => {
            animationFrameId = requestAnimationFrame(animate);
            if (document.hidden) return;

            const t = clock.getElapsedTime();

            coreMesh.rotation.y =  t * 0.15;
            coreMesh.rotation.x =  t * 0.08;
            innerMesh.rotation.y = -t * 0.25;
            innerMesh.rotation.x = -t * 0.10;
            starField.rotation.y =  t * 0.02;

            targetX += (mouseX - targetX) * 0.05;
            targetY += (mouseY - targetY) * 0.05;

            coreMesh.position.x  = innerMesh.position.x  = targetX * 0.5;
            coreMesh.position.y  = innerMesh.position.y  = -targetY * 0.5;

            renderer.render(scene, camera);
        };

        animate();
        document.addEventListener('visibilitychange', () => {
            if (document.hidden && animationFrameId) {
                cancelAnimationFrame(animationFrameId);
                animationFrameId = null;
            } else if (!document.hidden && !animationFrameId) {
                animate();
            }
        });
    }

    // ============================================================
    // 2.  THEME ENGINE  (runs AFTER Three.js so materials exist)
    // ============================================================
    const themeBtn  = document.getElementById('theme-toggle-btn');
    const knobEl    = themeBtn ? themeBtn.querySelector('.switch-knob') : null;
    const knobIcon  = knobEl   ? knobEl.querySelector('i')              : null;

    function applyThreeColors(isDark) {
        if (!coreMaterial) return;           // Three.js not ready (ignore)
        if (isDark) {
            coreMaterial.color.setHex(0x8B5CF6); coreMaterial.opacity = 0.35;
            innerMaterial.color.setHex(0x3B82F6); innerMaterial.opacity = 0.20;
            starMaterial.color.setHex(0xffffff);  starMaterial.opacity  = 0.60;
        } else {
            coreMaterial.color.setHex(0x6D28D9); coreMaterial.opacity = 0.25;
            innerMaterial.color.setHex(0x1D4ED8); innerMaterial.opacity = 0.15;
            starMaterial.color.setHex(0x475569);  starMaterial.opacity  = 0.45;
        }
    }

    function setTheme(theme) {
        const isDark = theme === 'dark';
        if (isDark) {
            htmlEl.classList.add('dark');
        } else {
            htmlEl.classList.remove('dark');
        }
        try {
            localStorage.setItem('theme', theme);
        } catch (error) {
            // Ignore storage failures in restricted environments
        }

        if (knobEl) {
            knobEl.classList.toggle('knob-dark', isDark);
        }
        if (knobIcon) {
            knobIcon.className = isDark ? 'fa-solid fa-moon' : 'fa-solid fa-sun';
            knobIcon.style.color = '#fff';
            knobIcon.style.fontSize = '10px';
        }

        applyThreeColors(isDark);
    }

    // Determine initial theme
    let savedTheme = null;
    try {
        savedTheme = localStorage.getItem('theme');
    } catch (error) {
        savedTheme = null;
    }
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    setTheme(savedTheme || (prefersDark ? 'dark' : 'light'));

    // Toggle button
    if (themeBtn) {
        themeBtn.addEventListener('click', () => {
            const nowDark = htmlEl.classList.contains('dark');
            setTheme(nowDark ? 'light' : 'dark');
        });
    }

    // ============================================================
    // 3.  SKILL CARD GLOW  (cursor-follow radial gradient)
    // ============================================================
    document.querySelectorAll('.skill-card').forEach(card => {
        const updateGlowPosition = e => {
            const r = card.getBoundingClientRect();
            card.style.setProperty('--x', `${e.clientX - r.left}px`);
            card.style.setProperty('--y', `${e.clientY - r.top}px`);
        };

        card.addEventListener('pointermove', updateGlowPosition);
        card.addEventListener('pointerleave', () => {
            card.style.setProperty('--x', '50%');
            card.style.setProperty('--y', '50%');
        });
    });

    // ============================================================
    // 4.  GSAP – PAGE ANIMATIONS & 3D SCROLL EFFECTS
    // ============================================================
    if (typeof gsap !== 'undefined') {

        // — Progress bar
        gsap.to('#progress-bar', {
            width: '100%',
            ease: 'none',
            scrollTrigger: {
                trigger: 'body',
                start: 'top top',
                end: 'bottom bottom',
                scrub: 0.3
            }
        });

        // — Hero entrance
        gsap.timeline()
            .fromTo('#hero-title',
                { opacity: 0, y: 60 },
                { opacity: 1, y: 0, duration: 1.2, ease: 'power4.out' })
            .fromTo('#hero-subtitle',
                { opacity: 0, y: 35 },
                { opacity: 1, y: 0, duration: 1.0, ease: 'power3.out' }, '-=0.8')
            .fromTo('#hero-cta',
                { opacity: 0, y: 20 },
                { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' }, '-=0.6');

        // — 3D MESH SCALE ON SCROLL (shrinks as About section enters)
        if (coreMesh) {
            gsap.to(coreMesh.scale, {
                x: 0.55, y: 0.55, z: 0.55,
                scrollTrigger: {
                    trigger: '#about',
                    start: 'top bottom',
                    end: 'bottom top',
                    scrub: 0.5
                }
            });
        }

        // — CAMERA DEPTH ON SCROLL (pushes camera back as Skills section scrolls)
        if (camera) {
            gsap.to(camera.position, {
                z: 14,
                scrollTrigger: {
                    trigger: '#skills',
                    start: 'top bottom',
                    end: 'bottom top',
                    scrub: 1
                }
            });
        }

        // — Reveal-up elements
        document.querySelectorAll('.reveal-up').forEach(el => {
            gsap.fromTo(el,
                { opacity: 0, y: 40 },
                {
                    opacity: 1, y: 0,
                    duration: 0.85,
                    ease: 'power3.out',
                    scrollTrigger: {
                        trigger: el,
                        start: 'top 90%',
                        toggleActions: 'play none none none'
                    }
                }
            );
        });
    }

    // ============================================================
    // 5.  PROJECT FILTER TABS
    // ============================================================
    const filterTabs  = document.querySelectorAll('.project-tab');
    const projectCards = document.querySelectorAll('.project-card');

    filterTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            filterTabs.forEach(t => {
                t.classList.remove('bg-slate-900', 'text-white', 'dark:bg-white', 'dark:text-black', 'bg-white', 'text-black');
                t.classList.add('text-slate-400');
            });
            tab.classList.remove('text-slate-400');
            if (htmlEl.classList.contains('dark')) {
                tab.classList.add('bg-white', 'text-black');
            } else {
                tab.classList.add('bg-slate-900', 'text-white');
            }

            const filter = tab.dataset.filter;

            const visible = [];
            projectCards.forEach(card => {
                const tags = card.dataset.tags || '';
                const show = filter === 'all' || tags.split(' ').includes(filter);
                card.style.display = show ? 'flex' : 'none';
                if (show) visible.push(card);
            });

            if (typeof gsap !== 'undefined' && visible.length) {
                gsap.fromTo(visible,
                    { opacity: 0, scale: 0.96 },
                    { opacity: 1, scale: 1, duration: 0.35, stagger: 0.04, ease: 'power2.out' }
                );
            }
        });
    });

    // ============================================================
    // 6.  MOBILE NAV
    // ============================================================
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu    = document.getElementById('mobile-menu');

    if (mobileMenuBtn && mobileMenu) {
        mobileMenuBtn.addEventListener('click', () => mobileMenu.classList.toggle('hidden'));
        document.querySelectorAll('.mobile-link').forEach(link => {
            link.addEventListener('click', () => mobileMenu.classList.add('hidden'));
        });
    }

});
