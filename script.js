(function () {
    const root = document.documentElement;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia('(pointer: fine)').matches;

    // cursor propio
    function initCursor() {
        const cursor = document.querySelector('.cursor');
        if (!cursor) return;
        root.classList.add('has-cursor');
        let tx = 0, ty = 0, x = 0, y = 0, raf = 0, seen = false;
        const draw = () => {
            x += (tx - x) * 0.4; y += (ty - y) * 0.4;
            cursor.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-50%)';
            raf = (Math.abs(tx - x) > 0.1 || Math.abs(ty - y) > 0.1) ? requestAnimationFrame(draw) : 0;
        };
        const hide = () => cursor.classList.add('is-hidden');
        window.addEventListener('mousemove', (e) => {
            tx = e.clientX; ty = e.clientY;
            if (!seen) { seen = true; x = tx; y = ty; }
            cursor.classList.remove('is-hidden');
            if (!raf) raf = requestAnimationFrame(draw);
        }, { passive: true });
        // si el ratón sale de la ventana lo escondo
        document.addEventListener('mouseout', (e) => { if (!e.relatedTarget) hide(); });
        root.addEventListener('mouseleave', hide);
        window.addEventListener('blur', hide);
        document.addEventListener('visibilitychange', () => { if (document.hidden) hide(); });
        document.addEventListener('mouseover', (e) => {
            cursor.classList.toggle('active', !!(e.target.closest && e.target.closest('a, button, .magnetic, .project-card:has(.project-link)')));
        });
    }
    if (fine && !reduce) initCursor();

    // si no cargan las librerías o se piden menos animaciones, la web se ve normal
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined' || reduce) {
        root.classList.add('no-anim'); root.classList.remove('js');
        initNav(null);
        return;
    }
    gsap.registerPlugin(ScrollTrigger);

    // scroll suave
    const lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    initNav(lenis);

    const splitChars = (el) => {
        el.setAttribute('aria-label', el.textContent.trim());
        return new SplitType(el, { types: 'words,chars' }).chars;
    };

    // el hero entra directo, sin pantalla de carga
    // espero un poco a las fuentes para que las letras se midan bien
    Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 900))]).then(intro);

    function intro() {
        const chars = [...document.querySelectorAll('.hero-title .split-text')].flatMap(splitChars);
        const tl = gsap.timeline();
        tl.fromTo('.hero-image-wrapper', { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 1.4, ease: 'power3.out' }, 0)
          .fromTo(chars, { yPercent: 110, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, stagger: 0.035, duration: 1.1, ease: 'power4.out' }, 0.1)
          .fromTo('.hero .fade-up', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, stagger: 0.15, duration: 1, ease: 'power3.out' }, 0.6)
          .fromTo('.nav-logo, .nav-links a, .nav-toggle', { opacity: 0, y: -16 }, { opacity: 1, y: 0, stagger: 0.06, duration: 0.7, ease: 'power3.out', clearProps: 'opacity,transform' }, 0.4);
        gsap.set(['.navbar', '.hero-title'], { autoAlpha: 1 });
        initScroll();
        ScrollTrigger.refresh();
        window.addEventListener('load', () => ScrollTrigger.refresh());
    }

    // animaciones con el scroll
    function initScroll() {
        const mm = gsap.matchMedia();
        mm.add({ desktop: '(min-width: 901px)', mobile: '(max-width: 900px)' }, (ctx) => {
            const { desktop } = ctx.conditions;

            // barra de progreso y sección activa en el menú
            gsap.to('.scroll-progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });
            const navLinks = [...document.querySelectorAll('.nav-links a[href^="#"]')];
            ['about', 'skills', 'projects', 'trayectoria', 'contact'].forEach((id) => ScrollTrigger.create({
                trigger: '#' + id, start: 'top 55%', end: 'bottom 55%',
                onToggle: (s) => { if (s.isActive) navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + id)); }
            }));

            gsap.to('.hero-image-wrapper', { yPercent: desktop ? -10 : -5, scale: 1.04, ease: 'none',
                scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 } });
            gsap.to('.hero-left', { yPercent: desktop ? 25 : 10, opacity: 0, ease: 'none',
                scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom 30%', scrub: 0.6 } });

            document.querySelectorAll('.section-title.split-text').forEach((t) => {
                gsap.from(splitChars(t), { yPercent: 100, opacity: 0, stagger: 0.02, duration: 0.8, ease: 'power3.out',
                    scrollTrigger: { trigger: t, start: 'top 88%', once: true } });
            });

            gsap.utils.toArray('.section .fade-up').forEach((el) => {
                if (el.closest('.section-header') || el.classList.contains('timeline-item')) return;
                gsap.from(el, { y: 36, opacity: 0, duration: 1, ease: 'power3.out',
                    scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
            });

            gsap.utils.toArray('.project-card').forEach((card, i) => {
                gsap.from(card, { opacity: 0, y: 40, duration: 0.9, delay: desktop ? (i % 2) * 0.12 : 0, ease: 'power3.out', clearProps: 'transform,opacity',
                    scrollTrigger: { trigger: card, start: 'top 90%', once: true } });
            });

            gsap.utils.toArray('.timeline').forEach((tl) => gsap.fromTo(tl, { '--p': 0 }, { '--p': 1, ease: 'none',
                scrollTrigger: { trigger: tl, start: 'top 70%', end: 'bottom 70%', scrub: true } }));
            gsap.utils.toArray('.timeline-item').forEach((it) => {
                const dot = it.querySelector('.timeline-dot');
                gsap.from(it, { opacity: 0, y: 24, duration: 0.8, ease: 'power3.out',
                    scrollTrigger: { trigger: it, start: 'top 90%', once: true } });
                gsap.from(dot, { scale: 0, duration: 0.5, ease: 'back.out(2)',
                    scrollTrigger: { trigger: it, start: 'top 90%', once: true } });
            });

        });
    }

    // botones magnéticos
    if (fine) {
        document.querySelectorAll('.magnetic').forEach((btn) => {
            btn.addEventListener('mousemove', (e) => {
                const r = btn.getBoundingClientRect();
                gsap.to(btn, { x: (e.clientX - r.left - r.width / 2) * 0.15, y: (e.clientY - r.top - r.height / 2) * 0.15, duration: 0.5, ease: 'power2.out' });
            });
            btn.addEventListener('mouseleave', () => gsap.to(btn, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.3)' }));
        });
    }

    // menú del móvil y enlaces internos
    function initNav(l) {
        const nav = document.querySelector('.navbar');
        const toggle = document.querySelector('.nav-toggle');
        const setOpen = (open) => {
            nav.classList.toggle('nav-open', open);
            toggle.setAttribute('aria-expanded', open);
            toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
            if (l) open ? l.stop() : l.start();
        };
        toggle.addEventListener('click', () => setOpen(!nav.classList.contains('nav-open')));
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
        document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
            const target = document.querySelector(a.getAttribute('href'));
            if (!target) return;
            setOpen(false);
            if (l) { e.preventDefault(); l.scrollTo(a.getAttribute('href') === '#home' ? 0 : target, { offset: 0 }); }
        }));
    }
})();
