(function () {
  'use strict';

  function initLightbox() {
    const lightbox = document.getElementById('momentLightbox');
    if (!lightbox) return;

    const lightboxImg = document.getElementById('lightboxImg');
    const closeBtn = document.getElementById('lightboxCloseBtn');
    const prevBtn = document.getElementById('lightboxPrevBtn');
    const nextBtn = document.getElementById('lightboxNextBtn');
    const counter = document.getElementById('lightboxCounter');

    let currentImages = [];
    let currentIndex = 0;
    let isOpen = false;

    function initGallerySizing(root) {
      const galleries = new Set();
      const cells = new Set();
      let resizeFrame = null;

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

      function registerCell(cell, index) {
        if (cells.has(cell)) return;
        cells.add(cell);
        cell.style.setProperty('--moment-reveal-delay', `${Math.min(index, 5) * 0.1}s`);
        cell.classList.add('is-reveal-pending', 'is-image-loading');

        const image = cell.querySelector('img');
        if (image) {
          const markLoaded = () => {
            cell.classList.remove('is-image-loading');
            cell.classList.add('is-image-loaded');
          };
          const markFailed = () => {
            cell.classList.remove('is-image-loading');
            cell.classList.add('is-image-error');
          };
          image.addEventListener('load', markLoaded, { once: true });
          image.addEventListener('error', markFailed, { once: true });
          if (image.complete) {
            image.naturalWidth ? markLoaded() : markFailed();
          }
        }

        if (revealObserver) {
          revealObserver.observe(cell);
        } else {
          cell.classList.add('is-visible');
          cell.classList.remove('is-reveal-pending');
        }
      }

      function fitGallery(gallery) {
        const images = Array.from(gallery.querySelectorAll('img'));
        if (!images.length || !images.every((img) => img.naturalWidth && img.naturalHeight)) return;

        gallery.classList.remove('is-height-fitted');
        gallery.style.removeProperty('width');
        gallery.style.removeProperty('height');
        gallery.style.removeProperty('grid-template-rows');

        const galleryWidth = gallery.clientWidth;
        if (!galleryWidth) return;

        const styles = window.getComputedStyle(gallery);
        const columnGap = parseFloat(styles.columnGap) || 0;
        const rowGap = parseFloat(styles.rowGap) || 0;
        const cellWidth = (galleryWidth - columnGap) / 2;
        const rowHeights = [];

        for (let index = 0; index < images.length; index += 2) {
          const firstHeight = cellWidth * images[index].naturalHeight / images[index].naturalWidth;
          const secondImage = images[index + 1];
          const secondHeight = secondImage
            ? cellWidth * secondImage.naturalHeight / secondImage.naturalWidth
            : 0;
          rowHeights.push(Math.max(firstHeight, secondHeight));
        }

        const naturalHeight = rowHeights.reduce((total, height) => total + height, 0)
          + rowGap * Math.max(rowHeights.length - 1, 0);
        const maxHeight = Math.min(window.innerHeight * 0.7, 640);

        if (naturalHeight <= maxHeight) {
          return;
        }

        const availableRowsHeight = Math.max(maxHeight - rowGap * (rowHeights.length - 1), 0);
        const scale = availableRowsHeight / rowHeights.reduce((total, height) => total + height, 0);
        const fittedRows = rowHeights.map((height) => `${height * scale}px`).join(' ');

        gallery.classList.add('is-height-fitted');
        gallery.style.width = `${galleryWidth * scale}px`;
        gallery.style.height = `${maxHeight}px`;
        gallery.style.gridTemplateRows = fittedRows;
      }

      function registerGallery(gallery) {
        if (galleries.has(gallery)) return;
        galleries.add(gallery);
        gallery.querySelectorAll('.moment-gallery__cell').forEach((cell, index) => {
          registerCell(cell, index);
        });
        if (gallery.dataset.layout !== 'grid') return;
        gallery.querySelectorAll('img').forEach((img) => {
          img.addEventListener('load', () => fitGallery(gallery));
        });
        fitGallery(gallery);
      }

      function fitAllGalleries() {
        galleries.forEach(fitGallery);
      }

      root.querySelectorAll('.moment-gallery').forEach(registerGallery);
      window.addEventListener('resize', () => {
        if (resizeFrame) cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(fitAllGalleries);
      });

      const observer = new MutationObserver(() => {
        root.querySelectorAll('.moment-gallery').forEach(registerGallery);
      });
      observer.observe(root, { childList: true, subtree: true });
    }

    const galleryRoot = document.querySelector('.moments-container');
    if (galleryRoot) initGallerySizing(galleryRoot);

    function updateView() {
      if (!currentImages.length) return;
      const curImg = currentImages[currentIndex];
      lightboxImg.src = curImg.src;
      lightboxImg.alt = curImg.alt || '预览大图';

      const total = currentImages.length;
      if (total > 1) {
        if (counter) counter.textContent = `第 ${currentIndex + 1} 张，共 ${total} 张`;
        if (prevBtn) prevBtn.style.display = 'flex';
        if (nextBtn) nextBtn.style.display = 'flex';
      } else {
        if (counter) counter.textContent = '';
        if (prevBtn) prevBtn.style.display = 'none';
        if (nextBtn) nextBtn.style.display = 'none';
      }
    }

    function openLightbox(images, index) {
      currentImages = images;
      currentIndex = index;
      isOpen = true;
      lightbox.classList.add('active');
      lightbox.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      updateView();
    }

    function closeLightbox() {
      if (!isOpen) return;
      isOpen = false;
      lightbox.classList.remove('active');
      lightbox.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      setTimeout(() => {
        if (!isOpen && lightboxImg) lightboxImg.src = '';
      }, 250);
    }

    function prevImage() {
      if (!isOpen || currentImages.length <= 1) return;
      currentIndex = (currentIndex - 1 + currentImages.length) % currentImages.length;
      updateView();
    }

    function nextImage() {
      if (!isOpen || currentImages.length <= 1) return;
      currentIndex = (currentIndex + 1) % currentImages.length;
      updateView();
    }

    // Attach click events on moment images
    const roots = document.querySelectorAll('[data-image-lightbox-root]');
    roots.forEach((root) => {
      root.addEventListener('click', (e) => {
        const target = e.target;
        if (target.tagName.toLowerCase() !== 'img') return;

        // Skip avatar
        if (target.classList.contains('moment-avatar')) return;

        // Check if inside gallery
        const gallery = target.closest('.moment-gallery');
        if (gallery) {
          const imgs = Array.from(gallery.querySelectorAll('img'));
          const idx = imgs.indexOf(target);
          if (idx !== -1) {
            e.preventDefault();
            openLightbox(imgs, idx);
            return;
          }
        }

        // Check if inside moment body
        const body = target.closest('.moment-body');
        if (body) {
          const imgs = Array.from(body.querySelectorAll('img'));
          const idx = imgs.indexOf(target);
          if (idx !== -1) {
            e.preventDefault();
            openLightbox(imgs, idx);
          }
        }
      });
    });

    closeBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      closeLightbox();
    });

    prevBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      prevImage();
    });

    nextBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      nextImage();
    });

    // Close on backdrop click (click outside image)
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox || e.target.id === 'lightboxContent') {
        closeLightbox();
      }
    });

    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        closeLightbox();
      } else if (e.key === 'ArrowLeft') {
        prevImage();
      } else if (e.key === 'ArrowRight') {
        nextImage();
      }
    });

    // Touch swipe support on mobile
    let touchStartX = 0;
    let touchStartY = 0;

    lightbox.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }
    }, { passive: true });

    lightbox.addEventListener('touchend', (e) => {
      if (e.changedTouches.length === 1) {
        const diffX = e.changedTouches[0].clientX - touchStartX;
        const diffY = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(diffX) > 45 && Math.abs(diffX) > Math.abs(diffY)) {
          if (diffX > 0) {
            prevImage();
          } else {
            nextImage();
          }
        }
      }
    }, { passive: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLightbox);
  } else {
    initLightbox();
  }
})();
