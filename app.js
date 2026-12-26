document.addEventListener('DOMContentLoaded', () => {
  const preloader = document.getElementById('preloader');
  const navbar = document.getElementById('navbar');
  const heroCards = document.getElementById('hero-cards');
  const yearEl = document.getElementById('year');

  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // 1. Ocultar preloader con seguridad (load + readyState + respaldo por tiempo)
  function ocultarPreloader() {
    if (!preloader || preloader.classList.contains('hidden')) return;
    preloader.classList.add('hidden');
    preloader.style.pointerEvents = 'none';
  }

  if (preloader) {
    if (document.readyState === 'complete') {
      setTimeout(ocultarPreloader, 350);
    } else {
      window.addEventListener('load', () => setTimeout(ocultarPreloader, 350), { once: true });
    }
    setTimeout(ocultarPreloader, 2200);
  }

  let todasLasFotos = [];
  let listaLightbox = [];
  let indiceActual = 0;

  const CATEGORIAS = ['boda', 'xv', 'graduaciones', 'estudio', 'religion', 'drone'];
  const NOMBRES_CATEGORIA = {
    boda: 'BODA',
    xv: 'XV AÑOS',
    graduaciones: 'GRADUACIONES',
    estudio: 'SESIONES DE ESTUDIO',
    religion: 'RELIGIÓN',
    drone: 'DRONE'
  };

  function escaparHTML(texto = '') {
    return String(texto)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function extraerYoutubeId(valor = '') {
    const limpio = String(valor || '').trim();
    if (!limpio) return '';
    if (/^[a-zA-Z0-9_-]{11}$/.test(limpio)) return limpio;

    try {
      const url = new URL(limpio);
      if (url.hostname.includes('youtu.be')) {
        return url.pathname.replace(/^\/+/, '').split('/')[0] || '';
      }
      if (url.searchParams.get('v')) {
        return url.searchParams.get('v') || '';
      }
      const parts = url.pathname.split('/').filter(Boolean);
      const embedIdx = parts.findIndex((p) => p === 'embed' || p === 'shorts');
      if (embedIdx >= 0 && parts[embedIdx + 1]) {
        return parts[embedIdx + 1];
      }
    } catch (_) {
      return limpio;
    }
    return '';
  }

  function obtenerMiniaturaItem(item) {
    if (item && item.imagen) return item.imagen;
    const ytId = extraerYoutubeId(item && item.youtubeId);
    if (ytId) return `https://i.ytimg.com/vi/${encodeURIComponent(ytId)}/hqdefault.jpg`;
    return '';
  }

  function evaluarOrientacionImagen(img) {
    const card = img.closest('.photo-card');
    if (!card || !img.naturalWidth || !img.naturalHeight) return;
    card.classList.toggle('is-vertical', img.naturalHeight > img.naturalWidth);
  }

  function configurarOrientaciones(contenedor) {
    if (!contenedor) return;
    const imgs = contenedor.querySelectorAll('.photo-card img');
    imgs.forEach((img) => {
      if (img.complete && img.naturalWidth > 0) {
        evaluarOrientacionImagen(img);
      } else {
        img.addEventListener('load', () => evaluarOrientacionImagen(img), { once: true });
      }
    });
  }

  // 2. Cargar catálogo desde data.json (o FOTOS_DATA si existe)
  async function cargarCatalogo() {
    const tieneGaleria = Boolean(document.querySelector('.portfolio-main'));
    if (!heroCards && !tieneGaleria) return;

    try {
      let data;

      if (typeof window.FOTOS_DATA !== 'undefined' && Array.isArray(window.FOTOS_DATA)) {
        data = window.FOTOS_DATA;
      } else {
        const res = await fetch('data.json', { cache: 'no-store' });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} al cargar data.json`);
        }
        data = await res.json();
      }

      if (!Array.isArray(data)) {
        throw new Error('El catálogo debe ser un arreglo [ ... ]');
      }

      todasLasFotos = data.filter(
        (item) => item && typeof item === 'object' && (item.imagen || extraerYoutubeId(item.youtubeId))
      );

      if (heroCards) {
        renderHeroCards(todasLasFotos);
      }

      if (tieneGaleria) {
        renderSeccionesPortafolio(todasLasFotos);
        const params = new URLSearchParams(window.location.search);
        const catParam = (params.get('cat') || 'todos').toLowerCase();
        const catInicial = CATEGORIAS.includes(catParam) ? catParam : 'todos';
        aplicarFiltroCategoria(catInicial);
      }
    } catch (err) {
      console.error('Error cargando el catálogo de fotos:', err);
      if (tieneGaleria) {
        const primerGrid = document.getElementById('grid-boda');
        if (primerGrid) {
          primerGrid.innerHTML =
            '<p style="color:#B5B5B0;">No se pudo cargar data.json. Verifica que el archivo sea válido y que estés sirviendo el sitio desde un servidor.</p>';
        }
      }
    }
  }

  // 3. Tarjetas flotantes del Hero en index.html
  function renderHeroCards(fotos) {
    const destacadas = fotos.filter((f) => Boolean(f.destacada) && obtenerMiniaturaItem(f)).slice(0, 4);
    const posiciones = [
      'top: 14%; left: 6%; transform: rotate(-7deg);',
      'top: 16%; right: 7%; transform: rotate(6deg);',
      'bottom: 12%; left: 10%; transform: rotate(5deg);',
      'bottom: 14%; right: 9%; transform: rotate(-6deg);'
    ];

    heroCards.innerHTML = destacadas
      .map(
        (foto, i) => `
      <div class="float-card" style="${posiciones[i] || ''}">
        <img src="${escaparHTML(obtenerMiniaturaItem(foto))}" alt="${escaparHTML(foto.titulo || 'Fotografía destacada')}">
      </div>
    `
      )
      .join('');
  }

  // 4. Renderizar secciones en portafolio.html
  function renderSeccionesPortafolio(fotos) {
    CATEGORIAS.forEach((cat) => {
      const contenedor = document.getElementById(`grid-${cat}`);
      if (!contenedor) return;

      const fotosCat = fotos.filter((f) => (f.categoria || '').toLowerCase() === cat);
      if (!fotosCat.length) {
        contenedor.innerHTML =
          '<p style="color:#8A8A85; font-size:0.9rem;">Próximamente nuevas fotografías en esta colección.</p>';
        return;
      }

      contenedor.innerHTML = fotosCat
        .map((foto) => {
          const globalIndex = fotos.indexOf(foto);
          const ytId = extraerYoutubeId(foto.youtubeId);
          const thumb = obtenerMiniaturaItem(foto);
          const badgeHTML = ytId
            ? `<span class="video-badge" style="position:absolute;top:12px;right:12px;background:rgba(18,18,18,0.85);color:#F2B705;border:1px solid rgba(242,183,5,0.45);padding:0.2rem 0.55rem;border-radius:999px;font-family:'Space Mono',monospace;font-size:0.68rem;pointer-events:none;">YOUTUBE</span>`
            : '';

          return `
            <article class="photo-card ${ytId ? 'is-video' : ''}" data-global-index="${globalIndex}">
              <img src="${escaparHTML(thumb)}" alt="${escaparHTML(foto.titulo || cat)}" loading="lazy">
              ${badgeHTML}
              <div class="photo-overlay">
                <span>${escaparHTML(foto.equipo || '')}</span>
                <h3>${escaparHTML(foto.titulo || '')}</h3>
              </div>
            </article>
          `;
        })
        .join('');

      configurarOrientaciones(contenedor);
    });

    document.querySelectorAll('.photo-card').forEach((card) => {
      card.addEventListener('click', () => {
        const idx = Number(card.dataset.globalIndex);
        if (!Number.isNaN(idx)) {
          abrirLightbox(idx);
        }
      });
    });
  }

  // 5. Filtros de categoría
  const filterBtns = document.querySelectorAll('.filter-btn');
  const categoryBlocks = document.querySelectorAll('.category-block');

  function aplicarFiltroCategoria(categoria) {
    filterBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.filter === categoria);
    });

    categoryBlocks.forEach((block) => {
      const secCat = block.dataset.categorySection;
      const mostrar = categoria === 'todos' || secCat === categoria;
      block.classList.toggle('hidden-section', !mostrar);
      if (mostrar) {
        configurarOrientaciones(block);
      }
    });

    listaLightbox =
      categoria === 'todos'
        ? [...todasLasFotos]
        : todasLasFotos.filter((f) => (f.categoria || '').toLowerCase() === categoria);
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = (btn.dataset.filter || 'todos').toLowerCase();
      aplicarFiltroCategoria(cat);

      try {
        const url = new URL(window.location.href);
        if (cat === 'todos') {
          url.searchParams.delete('cat');
        } else {
          url.searchParams.set('cat', cat);
        }
        window.history.replaceState({}, '', url);
      } catch (_) {
        // Ignorar si el historial no permite replaceState en algún entorno
      }
    });
  });

  // 6. Lightbox (soporta imagen y YouTube)
  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lb-img');
  const lbTitle = document.getElementById('lb-title');
  const lbMeta = document.getElementById('lb-meta');
  const lbClose = document.getElementById('lb-close');
  const lbPrev = document.getElementById('lb-prev');
  const lbNext = document.getElementById('lb-next');

  let lbIframe = null;
  if (lbImg && lbImg.parentElement) {
    lbIframe = document.getElementById('lb-youtube') || document.createElement('iframe');
    lbIframe.id = 'lb-youtube';
    lbIframe.allow =
      'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
    lbIframe.allowFullscreen = true;
    lbIframe.style.cssText =
      'display:none;width:min(88vw,920px);aspect-ratio:16/9;border:1px solid var(--border-dark);border-radius:8px;background:#000;';
    if (!lbIframe.parentElement) {
      lbImg.insertAdjacentElement('afterend', lbIframe);
    }
  }

  function detenerLightboxVideo() {
    if (lbIframe) {
      lbIframe.src = '';
      lbIframe.style.display = 'none';
    }
  }

  function abrirLightbox(globalIndex) {
    if (!lightbox || !listaLightbox.length) return;
    const fotoSeleccionada = todasLasFotos[globalIndex];
    const foundIndex = listaLightbox.indexOf(fotoSeleccionada);
    indiceActual = foundIndex >= 0 ? foundIndex : 0;
    actualizarLightbox();
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function cerrarLightbox() {
    if (!lightbox) return;
    detenerLightboxVideo();
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function actualizarLightbox() {
    const item = listaLightbox[indiceActual];
    if (!item) return;

    const catKey = (item.categoria || '').toLowerCase();
    const ytId = extraerYoutubeId(item.youtubeId);

    if (ytId && lbIframe) {
      if (lbImg) {
        lbImg.style.display = 'none';
        lbImg.removeAttribute('src');
      }
      lbIframe.style.display = 'block';
      lbIframe.src = `https://www.youtube.com/embed/${encodeURIComponent(ytId)}?rel=0&autoplay=1`;
    } else {
      detenerLightboxVideo();
      if (lbImg) {
        lbImg.style.display = 'block';
        lbImg.src = obtenerMiniaturaItem(item);
        lbImg.alt = item.titulo || '';
      }
    }

    if (lbTitle) {
      lbTitle.textContent = item.titulo || '';
    }

    if (lbMeta) {
      const partes = [
        NOMBRES_CATEGORIA[catKey] || '',
        item.equipo || '',
        item.lugar || ''
      ].filter(Boolean);
      lbMeta.textContent = partes.join(' · ');
    }
  }

  function fotoAnterior() {
    if (!listaLightbox.length) return;
    indiceActual = (indiceActual - 1 + listaLightbox.length) % listaLightbox.length;
    actualizarLightbox();
  }

  function fotoSiguiente() {
    if (!listaLightbox.length) return;
    indiceActual = (indiceActual + 1) % listaLightbox.length;
    actualizarLightbox();
  }

  if (lightbox && lbClose && lbPrev && lbNext) {
    lbClose.addEventListener('click', cerrarLightbox);
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) cerrarLightbox();
    });
    lbPrev.addEventListener('click', fotoAnterior);
    lbNext.addEventListener('click', fotoSiguiente);

    document.addEventListener('keydown', (e) => {
      if (!lightbox.classList.contains('open')) return;
      if (e.key === 'Escape') cerrarLightbox();
      if (e.key === 'ArrowLeft') fotoAnterior();
      if (e.key === 'ArrowRight') fotoSiguiente();
    });
  }

  // 7. Adaptar navbar según tema claro/oscuro de la sección visible
  const sections = document.querySelectorAll('section[data-theme], main[data-theme]');
  let tickingScroll = false;

  function actualizarNavbarTema() {
    if (!navbar || !sections.length) return;
    const scrollPos = window.scrollY + 95;
    let temaActual = sections[0].getAttribute('data-theme') || 'dark';

    sections.forEach((sec) => {
      const top = sec.offsetTop;
      const height = sec.offsetHeight;
      if (scrollPos >= top && scrollPos < top + height) {
        temaActual = sec.getAttribute('data-theme') || temaActual;
      }
    });

    navbar.classList.toggle('light-mode', temaActual === 'light' || temaActual === 'warm');
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!tickingScroll) {
        tickingScroll = true;
        window.requestAnimationFrame(() => {
          actualizarNavbarTema();
          tickingScroll = false;
        });
      }
    },
    { passive: true }
  );

  actualizarNavbarTema();

  // 8. Animación Reveal al hacer scroll
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && revealEls.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('visible'));
  }

  // 9. Formulario de contacto (solo si no estás usando el chat de Trello)
  const contactForm = document.getElementById('contact-form');
  const formStatus = document.getElementById('form-status');

  if (contactForm && contactForm.id !== 'chat-input-form') {
    contactForm.addEventListener('submit', (e) => {
      const actionUrl = (contactForm.getAttribute('action') || '').trim();
      if (!actionUrl || actionUrl.includes('tu-correo')) {
        e.preventDefault();
        if (formStatus) {
          formStatus.style.color = '#F2B705';
          formStatus.textContent =
            'Solicitud lista. Configura el atributo action del formulario con tu correo o servicio de formularios para recibir envíos.';
        }
      }
    });
  }

  cargarCatalogo();
});
