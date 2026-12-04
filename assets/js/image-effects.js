(function () {
  'use strict';

  function initImageEffects(root) {
    const images = Array.from(root.querySelectorAll('img'));
    if (!images.length) return;

    root.classList.add('is-motion-ready', 'is-image-effects-ready');

    const revealObserver = 'IntersectionObserver' in window
      ? new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          entry.target.classList.remove('is-reveal-pending');
          observer.unobserve(entry.target);
        });
      }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 })
      : null;

    images.forEach((image, index) => {
      image.style.setProperty('--image-reveal-delay', `${Math.min(index, 5) * 0.1}s`);
      image.classList.add('is-reveal-pending', 'is-image-loading');

      const markLoaded = () => {
        image.classList.remove('is-image-loading');
        image.classList.add('is-image-loaded');
      };
      const markFailed = () => {
        image.classList.remove('is-image-loading');
        image.classList.add('is-image-error');
      };

      image.addEventListener('load', markLoaded, { once: true });
      image.addEventListener('error', markFailed, { once: true });
      if (image.complete) {
        image.naturalWidth ? markLoaded() : markFailed();
      }

      if (revealObserver) {
        revealObserver.observe(image);
      } else {
        image.classList.add('is-visible');
        image.classList.remove('is-reveal-pending');
      }
    });
  }

  const content = document.querySelector('.post-content.md-content');
  if (content) initImageEffects(content);
})();
