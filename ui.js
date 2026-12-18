// ============================================================================
// LANDING SHELL INTERACTIONS (Isolated from elevatorLogic.js & app.js)
// ============================================================================
(() => {
  const root = document.documentElement;
  const header = document.getElementById('site-header');
  const themeBtn = document.getElementById('theme-toggle');
  const themeLabel = themeBtn?.querySelector('.theme-label');
  const focusSimBtn = document.getElementById('btn-focus-sim');
  const simFrame = document.getElementById('sim-frame');
  const parallaxEl = document.getElementById('hero-frame-parallax');
  const heroSection = document.getElementById('simulator');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Dark / Light theme toggle + persistence
  const applyTheme = (theme) => {
    root.setAttribute('data-theme', theme);
    if (themeLabel) themeLabel.textContent = theme === 'dark' ? 'Light' : 'Dark';
    try {
      localStorage.setItem('lift-sim-theme', theme);
    } catch (_) {}
  };

  try {
    const saved = localStorage.getItem('lift-sim-theme');
    if (saved === 'light' || saved === 'dark') applyTheme(saved);
  } catch (_) {}

  themeBtn?.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
  });

  // 2. Floating header backdrop blur on scroll
  const syncHeader = () => {
    header?.classList.toggle('scrolled', window.scrollY > 12);
  };
  syncHeader();
  window.addEventListener('scroll', syncHeader, { passive: true });

  // 3. "Test live lift" button scrolls to and highlights the simulator frame
  focusSimBtn?.addEventListener('click', () => {
    simFrame?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    if (simFrame) {
      simFrame.classList.remove('pulse');
      void simFrame.offsetWidth;
      simFrame.classList.add('pulse');
      window.setTimeout(() => simFrame.classList.remove('pulse'), 900);
    }
  });

  // 4. Safe progressive scroll reveals (keeps content visible if observer doesn't run)
  const revealEls = Array.from(document.querySelectorAll('.reveal'));
  if (!reduceMotion && 'IntersectionObserver' in window && revealEls.length) {
    root.classList.add('js-reveal');

    const markVisible = (el) => el.classList.add('is-visible');

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            markVisible(entry.target);
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px -20px 0px' }
    );

    revealEls.forEach((el) => {
      if (el.getBoundingClientRect().top < window.innerHeight + 60) {
        markVisible(el);
      } else {
        observer.observe(el);
      }
    });

    window.setTimeout(() => {
      revealEls.forEach((el) => {
        if (el.getBoundingClientRect().top < window.innerHeight + 200) {
          markVisible(el);
        }
      });
    }, 1000);
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  // 5. Subtle parallax depth on the hero simulator frame
  if (!reduceMotion && parallaxEl && heroSection) {
    let rafId = null;
    let pointerX = 0;
    let pointerY = 0;

    const renderTransform = () => {
      rafId = null;
      const scrollShift = Math.min(window.scrollY * 0.04, 20);
      parallaxEl.style.transform = `translate3d(${pointerX.toFixed(2)}px, ${(pointerY + scrollShift).toFixed(2)}px, 0)`;
    };

    const schedule = () => {
      if (rafId === null) rafId = window.requestAnimationFrame(renderTransform);
    };

    heroSection.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const rect = heroSection.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 5;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 4;
      schedule();
    });

    heroSection.addEventListener('pointerleave', () => {
      pointerX = 0;
      pointerY = 0;
      schedule();
    });

    window.addEventListener('scroll', schedule, { passive: true });
  }
})();