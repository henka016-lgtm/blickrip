(() => {
  'use strict';

  const doc = document;
  const main = doc.getElementById('main');
  const footer = doc.querySelector('.footer');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (selector, context = doc) => context.querySelector(selector);
  const $$ = (selector, context = doc) => Array.from(context.querySelectorAll(selector));

  const plural = (n, forms) => {
    const n10 = n % 10;
    const n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return forms[0];
    if (n10 >= 2 && n10 <= 4 && (n100 < 10 || n100 >= 20)) return forms[1];
    return forms[2];
  };

  /* ------------------------------------------------------------------------
     Видео: общие функции
     ------------------------------------------------------------------------ */
  const videoPlayers = $$('.video-card__player');
  const pauseAllVideos = (except = null) => {
    videoPlayers.forEach((video) => {
      if (video !== except && !video.paused && !video.ended) video.pause();
    });
  };

  /* ------------------------------------------------------------------------
     Год в подвале
     ------------------------------------------------------------------------ */
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ------------------------------------------------------------------------
     Шапка: фон при прокрутке
     ------------------------------------------------------------------------ */
  const header = $('.site-header');
  const updateHeader = () => {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 12);
  };
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  /* ------------------------------------------------------------------------
     Мобильное меню
     ------------------------------------------------------------------------ */
  const burger = $('.burger');
  const mobileMenu = $('#mobileMenu');
  const firstMenuLink = mobileMenu ? $('.mobile-menu__link', mobileMenu) : null;
  let menuOpen = false;

  const setBackgroundInert = (inert) => {
    if (main) main.inert = inert;
    if (footer) footer.inert = inert;
  };

  const openMenu = () => {
    if (!burger || !mobileMenu || menuOpen) return;
    pauseAllVideos();
    menuOpen = true;
    burger.classList.add('is-active');
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Закрыть меню');
    if (header) header.classList.add('is-menu-open');
    mobileMenu.classList.add('is-open');
    mobileMenu.removeAttribute('inert');
    mobileMenu.setAttribute('aria-hidden', 'false');
    doc.body.classList.add('menu-open');
    setBackgroundInert(true);
    if (firstMenuLink) {
      window.setTimeout(() => firstMenuLink.focus({ preventScroll: true }), 60);
    }
  };

  const closeMenu = (returnFocus = true) => {
    if (!burger || !mobileMenu || !menuOpen) return;
    menuOpen = false;
    burger.classList.remove('is-active');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню');
    if (header) header.classList.remove('is-menu-open');
    mobileMenu.classList.remove('is-open');
    mobileMenu.setAttribute('inert', '');
    mobileMenu.setAttribute('aria-hidden', 'true');
    doc.body.classList.remove('menu-open');
    setBackgroundInert(false);
    if (returnFocus) burger.focus({ preventScroll: true });
  };

  if (burger && mobileMenu) {
    burger.addEventListener('click', () => {
      if (menuOpen) closeMenu();
      else openMenu();
    });

    $$('.mobile-menu__link, .mobile-menu .btn', mobileMenu).forEach((link) => {
      link.addEventListener('click', () => closeMenu(false));
    });

    doc.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuOpen) {
        event.preventDefault();
        closeMenu();
      }
    });

    const desktopQuery = window.matchMedia('(min-width: 901px)');
    const onDesktopChange = (event) => {
      if (event.matches) closeMenu(false);
    };
    if (typeof desktopQuery.addEventListener === 'function') {
      desktopQuery.addEventListener('change', onDesktopChange);
    } else if (typeof desktopQuery.addListener === 'function') {
      desktopQuery.addListener(onDesktopChange);
    }
  }

  /* ------------------------------------------------------------------------
     Активный пункт навигации
     ------------------------------------------------------------------------ */
  const navLinks = $$('.nav__link');
  const navSections = navLinks
    .map((link) => doc.getElementById((link.getAttribute('href') || '').slice(1)))
    .filter(Boolean);

  if ('IntersectionObserver' in window && navSections.length) {
    const navObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const link = navLinks.find((item) => item.getAttribute('href') === `#${entry.target.id}`);
        if (link) link.classList.toggle('is-active', entry.isIntersecting);
      });
    }, { rootMargin: '-42% 0px -52% 0px', threshold: 0 });

    navSections.forEach((section) => navObserver.observe(section));
  }

  /* ------------------------------------------------------------------------
     Появление блоков при прокрутке
     ------------------------------------------------------------------------ */
  const revealEls = $$('[data-reveal]');
  if (!('IntersectionObserver' in window) || prefersReducedMotion) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -7% 0px' });

    revealEls.forEach((el) => revealObserver.observe(el));
  }

  /* ------------------------------------------------------------------------
     Лёгкий параллакс коллажа в hero
     ------------------------------------------------------------------------ */
  const hero = $('.hero');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (hero && finePointer && !prefersReducedMotion) {
    let rafId = 0;
    let targetX = 0;
    let targetY = 0;

    const applyParallax = () => {
      rafId = 0;
      hero.style.setProperty('--mx', targetX.toFixed(3));
      hero.style.setProperty('--my', targetY.toFixed(3));
    };

    hero.addEventListener('pointermove', (event) => {
      const rect = hero.getBoundingClientRect();
      targetX = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - 0.5) * 1.6));
      targetY = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height - 0.5) * 1.6));
      if (!rafId) rafId = window.requestAnimationFrame(applyParallax);
    });

    hero.addEventListener('pointerleave', () => {
      targetX = 0;
      targetY = 0;
      if (!rafId) rafId = window.requestAnimationFrame(applyParallax);
    });
  }

  /* ------------------------------------------------------------------------
     Видео: запуск по обложке, звук только у одного ролика
     ------------------------------------------------------------------------ */
  $$('.video-card').forEach((card) => {
    const video = $('.video-card__player', card);
    const overlay = $('.video-card__overlay', card);
    if (!video || !overlay) return;

    const startVideo = () => {
      video.controls = true;
      pauseAllVideos(video);
      const playback = video.play();
      if (playback && typeof playback.catch === 'function') {
        playback.catch(() => {
          card.classList.remove('is-playing');
        });
      }
    };

    overlay.addEventListener('click', startVideo);

    video.addEventListener('play', () => {
      card.classList.add('is-playing');
      pauseAllVideos(video);
    });

    video.addEventListener('ended', () => {
      card.classList.remove('is-playing');
    });
  });

  /* ------------------------------------------------------------------------
     Галерея: фильтры
     ------------------------------------------------------------------------ */
  const filters = $$('.filter');
  const galleryGrid = $('#galleryGrid');
  const galleryItems = galleryGrid ? $$('.gallery__item', galleryGrid) : [];
  const galleryStatus = $('#galleryStatus');

  const itemMatchesFilter = (item, filter) => {
    if (filter === 'all') return true;
    if (filter === 'video') return item.dataset.video === 'true';
    return item.dataset.category === filter;
  };

  const applyFilter = (filter) => {
    if (!galleryGrid) return;

    let visibleCount = 0;
    galleryItems.forEach((item) => {
      const show = itemMatchesFilter(item, filter);
      item.classList.toggle('is-hidden', !show);
      if (show) {
        item.style.setProperty('--order', String(visibleCount));
        visibleCount += 1;
      }
    });

    galleryGrid.classList.toggle('is-filtered', filter !== 'all');

    filters.forEach((button) => {
      const isActive = button.dataset.filter === filter;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });

    if (galleryStatus) {
      galleryStatus.textContent = `Показано ${visibleCount} ${plural(visibleCount, ['кадр', 'кадра', 'кадров'])}`;
    }
  };

  filters.forEach((button) => {
    button.addEventListener('click', () => applyFilter(button.dataset.filter || 'all'));
  });

  /* ------------------------------------------------------------------------
     Лайтбокс
     ------------------------------------------------------------------------ */
  const lightbox = $('#lightbox');
  const lightboxImg = $('#lightboxImg');
  const lightboxTitle = $('#lightboxTitle');
  const lightboxSub = $('#lightboxSub');
  const lightboxTag = $('#lightboxTag');
  const lightboxCount = $('#lightboxCount');
  const lightboxClose = $('.lightbox__close', lightbox || doc);
  const lightboxPrev = $('.lightbox__nav--prev', lightbox || doc);
  const lightboxNext = $('.lightbox__nav--next', lightbox || doc);

  if (lightbox && lightboxImg && galleryItems.length) {
    const supportsDialog = typeof lightbox.showModal === 'function';
    let activeItems = [];
    let activeIndex = 0;
    let lastTrigger = null;

    const renderLightbox = (animate = true) => {
      const item = activeItems[activeIndex];
      if (!item) return;
      const sourceImg = $('img', item);
      const naturalWidth = sourceImg ? sourceImg.naturalWidth || Number(sourceImg.getAttribute('width')) || 430 : 430;
      const naturalHeight = sourceImg ? sourceImg.naturalHeight || Number(sourceImg.getAttribute('height')) || 430 : 430;

      // Вписываем фото в экран, сохраняя пропорции и не растягивая его сильнее 1.55×
      const maxWidth = Math.min(680, window.innerWidth * 0.86);
      const maxHeight = window.innerHeight * (window.innerWidth <= 640 ? 0.55 : 0.65);
      const scale = Math.max(0.2, Math.min(1.55, maxWidth / naturalWidth, maxHeight / naturalHeight));
      const fittedWidth = Math.round(naturalWidth * scale);
      const fittedHeight = Math.round(naturalHeight * scale);

      lightboxImg.style.setProperty('--lb-w', `${fittedWidth}px`);
      lightboxImg.style.setProperty('--lb-h', `${fittedHeight}px`);
      lightboxImg.src = sourceImg ? sourceImg.currentSrc || sourceImg.src : '';
      lightboxImg.alt = item.dataset.alt || (sourceImg ? sourceImg.alt : '');

      if (lightboxTitle) lightboxTitle.textContent = item.dataset.title || '';
      if (lightboxSub) lightboxSub.textContent = item.dataset.sub || '';
      if (lightboxTag) lightboxTag.textContent = item.dataset.tag || '';
      if (lightboxCount) lightboxCount.textContent = `${activeIndex + 1} / ${activeItems.length}`;
      lightbox.classList.toggle('is-single', activeItems.length < 2);

      if (animate && !prefersReducedMotion && typeof lightboxImg.animate === 'function') {
        lightboxImg.animate(
          [{ opacity: 0.35, transform: 'scale(.985)' }, { opacity: 1, transform: 'scale(1)' }],
          { duration: 300, easing: 'cubic-bezier(.22, 1, .36, 1)' }
        );
      }
    };

    const stepLightbox = (direction) => {
      if (activeItems.length < 2) return;
      activeIndex = (activeIndex + direction + activeItems.length) % activeItems.length;
      renderLightbox();
    };

    const cleanupLightbox = () => {
      doc.body.classList.remove('lightbox-open');
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus({ preventScroll: true });
      }
      lastTrigger = null;
    };

    const openLightbox = (item) => {
      pauseAllVideos();
      activeItems = galleryItems.filter((entry) => !entry.classList.contains('is-hidden'));
      activeIndex = Math.max(0, activeItems.indexOf(item));
      lastTrigger = item;
      renderLightbox();

      if (supportsDialog) {
        if (!lightbox.open) lightbox.showModal();
      } else {
        lightbox.setAttribute('open', '');
      }
      doc.body.classList.add('lightbox-open');
      if (lightboxClose) lightboxClose.focus({ preventScroll: true });
    };

    const closeLightbox = () => {
      if (supportsDialog) {
        if (lightbox.open) lightbox.close();
      } else {
        lightbox.removeAttribute('open');
        cleanupLightbox();
      }
    };

    galleryItems.forEach((item) => {
      item.addEventListener('click', () => openLightbox(item));
    });

    if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
    if (lightboxPrev) lightboxPrev.addEventListener('click', () => stepLightbox(-1));
    if (lightboxNext) lightboxNext.addEventListener('click', () => stepLightbox(1));

    lightbox.addEventListener('click', (event) => {
      if (event.target === lightbox) closeLightbox();
    });

    lightbox.addEventListener('close', cleanupLightbox);

    window.addEventListener('resize', () => {
      if (lightbox.open) renderLightbox(false);
    }, { passive: true });

    lightbox.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        stepLightbox(-1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        stepLightbox(1);
      } else if (event.key === 'Escape' && !supportsDialog) {
        event.preventDefault();
        closeLightbox();
      }
    });

    // Свайпы на тач-устройствах
    let touchStartX = null;
    let touchStartY = null;

    lightbox.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse') return;
      touchStartX = event.clientX;
      touchStartY = event.clientY;
    });

    lightbox.addEventListener('pointerup', (event) => {
      if (touchStartX === null || touchStartY === null) return;
      const dx = event.clientX - touchStartX;
      const dy = event.clientY - touchStartY;
      touchStartX = null;
      touchStartY = null;
      if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        stepLightbox(dx < 0 ? 1 : -1);
      }
    });

    lightbox.addEventListener('pointercancel', () => {
      touchStartX = null;
      touchStartY = null;
    });
  }

  /* ------------------------------------------------------------------------
     Копирование ника и уведомления
     ------------------------------------------------------------------------ */
  const toast = $('#toast');
  const toastText = $('#toastText');
  let toastTimer = 0;

  const showToast = (message) => {
    if (!toast || !toastText) return;
    const wasVisible = toast.classList.contains('is-visible');
    toastText.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    if (wasVisible && typeof toast.animate === 'function' && !prefersReducedMotion) {
      toast.animate(
        [{ transform: 'translate(-50%, 6px)' }, { transform: 'translate(-50%, 0)' }],
        { duration: 260, easing: 'cubic-bezier(.22, 1, .36, 1)' }
      );
    }
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2800);
  };

  const copyText = async (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (error) {
        // Переходим к запасному способу
      }
    }
    try {
      const helper = doc.createElement('textarea');
      helper.value = text;
      helper.setAttribute('readonly', '');
      helper.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
      doc.body.appendChild(helper);
      helper.select();
      helper.setSelectionRange(0, text.length);
      const copied = doc.execCommand('copy');
      helper.remove();
      return copied;
    } catch (error) {
      return false;
    }
  };

  $$('[data-copy]').forEach((button) => {
    button.addEventListener('click', async () => {
      const value = button.dataset.copy || '';
      const label = button.dataset.copyLabel || 'Текст';
      const copied = await copyText(value);

      if (copied) {
        button.classList.add('is-copied');
        showToast(`${label} ${value} скопирован — можно вставлять`);
        window.clearTimeout(button._copyTimer);
        button._copyTimer = window.setTimeout(() => button.classList.remove('is-copied'), 2600);
      } else {
        showToast(`Не получилось скопировать. Ник: ${value}`);
      }
    });
  });
})();
