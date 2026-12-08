document.addEventListener('DOMContentLoaded', () => {
  const preloader = document.getElementById('preloader');
  const navbar = document.getElementById('navbar');
  const heroCards = document.getElementById('hero-cards');
  const yearEl = document.getElementById('year');

  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // Ocultar preloader de forma segura (con load + respaldo por tiempo)
  function ocultarPreloader() {
    if (!preloader) return;
    preloader.classList.add('hidden');
    preloader.style.pointerEvents = 'none';
  }

  if (preloader) {
    if (document.readyState === 'complete') {
      setTimeout(ocultarPreloader, 400);
    } else {
      window.addEventListener('load', () => setTimeout(ocultarPreloader, 400), { once: true });
    }
    setTimeout(ocultarPreloader, 2200);
  }

  let todasLasFotos = [];
  let listaLightbox = [];
  let indiceActual = 0;

  const CATEGORIAS = ['boda', 'xv', 'graduaciones', 'estudio', 'religion'];
  const NOMBRES_CATEGORIA = {
    boda: 'BODA',
    xv: 'XV AÑOS',
    graduaciones: 'GRADUACIONES',
    estudio: 'SESIONES DE ESTUDIO',
    religion: 'RELIGIÓN'
  };

  // Cargar data.json en páginas que usen tarjetas flotantes o galería
  async function cargarCatalogo() {
    const tieneGaleria = Boolean(document.querySelector('.portfolio-main'));
    if (!heroCards && !tieneGaleria) return;

    try {
      const res = await fetch('data.json', { cache: 'no-store' });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} al cargar data.json`);
      }

      const data = await res.json();
      if (!Array.isArray(data)) {
        throw new Error('data.json debe contener un arreglo [ ... ]');
      }

      todasLasFotos = data;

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
      console.error('Error cargando data.json:', err);
      if (tieneGaleria) {
        const primerGrid = document.getElementById('grid-boda');
        if (primerGrid) {
          primerGrid.innerHTML = '<p style="color:#B5B5B0;">No se pudo cargar data.json. Verifica que el archivo sea válido y que estés sirviendo el sitio desde un servidor.</p>';
        }
      }
    }
  }

  function renderHeroCards(fotos) {
    const destacadas = fotos.filter(f => f && f.destacada && f.imagen).slice(0, 4);
    const posiciones = [
      'top: 14%; left: 6%; transform: rotate(-7deg);',
      'top: 16%; right: 7%; transform: rotate(6deg);',
      'bottom: 12%; left: 10%; transform: rotate(5deg);',
      'bottom: 14%; right: 9%; transform: rotate(-6deg);'
    ];

    heroCards.innerHTML = destacadas.map((foto, i) => `
      <div class="float-card" style="${posiciones[i] || ''}">
        <img src="${foto.imagen}" alt="${foto.titulo || 'Fotografía destacada'}">
      </div>
    `).join('');
  }

  function renderSeccionesPortafolio(fotos) {
    CATEGORIAS.forEach(cat => {
      const contenedor = document.getElementById(`grid-${cat}`);
      if (!contenedor) return;

      const fotosCat = fotos.filter(f => (f.categoria || '').toLowerCase() === cat);
      if (!fotosCat.length) {
        contenedor.innerHTML = '<p style="color:#8A8A85; font-size:0.9rem;">Próximamente nuevas fotografías en esta colección.</p>';
        return;
      }

      contenedor.innerHTML = fotosCat.map(foto => {
        const globalIndex = fotos.indexOf(foto);
        return `
          <article class="photo-card" data-global-index="${globalIndex}">
            <img src="${foto.imagen}" alt="${foto.titulo || cat}" loading="lazy">
            <div class="photo-overlay">
              <span>${foto.equipo || ''}</span>
              <h3>${foto.titulo || ''}</h3>
            </div>
          </article>
        `;
      }).join('');
    });

    document.querySelectorAll('.photo-card').forEach(card => {
      card.addEventListener('click', () => {
        const idx = Number(card.dataset.globalIndex);
        abrirLightbox(idx);
      });
    });
  }

  // Filtros en portafolio.html
  const filterBtns = document.querySelectorAll('.filter-btn');
  const categoryBlocks = document.querySelectorAll('.category-block');

  function aplicarFiltroCategoria(categoria) {
    filterBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.filter === categoria);
    });

    categoryBlocks.forEach(block => {
      const secCat = block.dataset.categorySection;
      if (categoria === 'todos' || secCat === categoria) {
        block.classList.remove('hidden-section');
      } else {
        block.classList.add('hidden-section');
      }
    });

    listaLightbox = categoria === 'todos'
      ? [...todasLasFotos]
      : todasLasFotos.filter(f => (f.categoria || '').toLowerCase() === categoria);
  }

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.filter || 'todos';
      aplicarFiltroCategoria(cat);
      const url = new URL(window.location.href);
      if (cat === 'todos') {
        url.searchParams.delete('cat');
      } else {
        url.searchParams.set('cat', cat);
      }
      window.history.replaceState({}, '', url);
    });
  });

  // Lightbox (solo si existe en la página actual)
  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lb-img');
  const lbTitle = document.getElementById('lb-title');
  const lbMeta = document.getElementById('lb-meta');
  const lbClose = document.getElementById('lb-close');
  const lbPrev = document.getElementById('lb-prev');
  const lbNext = document.getElementById('lb-next');

  function abrirLightbox(globalIndex) {
    if (!lightbox || !listaLightbox.length) return;
    const fotoSeleccionada = todasLasFotos[globalIndex];
    const foundIndex = listaLightbox.indexOf(fotoSeleccionada);
    indiceActual = foundIndex >= 0 ? foundIndex : 0;
    actualizarLightbox();
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
  }

  function cerrarLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
  }

  function actualizarLightbox() {
    const item = listaLightbox[indiceActual];
    if (!item || !lbImg) return;
    const catKey = (item.categoria || '').toLowerCase();
    lbImg.src = item.imagen;
    lbImg.alt = item.titulo || '';
    if (lbTitle) lbTitle.textContent = item.titulo || '';
    if (lbMeta) {
      const partes = [
        NOMBRES_CATEGORIA[catKey] || '',
        item.equipo || '',
        item.lugar || ''
      ].filter(Boolean);
      lbMeta.textContent = partes.join(' · ');
    }
  }

  if (lightbox && lbClose && lbPrev && lbNext) {
    lbClose.addEventListener('click', cerrarLightbox);
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) cerrarLightbox();
    });
    lbPrev.addEventListener('click', () => {
      if (!listaLightbox.length) return;
      indiceActual = (indiceActual - 1 + listaLightbox.length) % listaLightbox.length;
      actualizarLightbox();
    });
    lbNext.addEventListener('click', () => {
      if (!listaLightbox.length) return;
      indiceActual = (indiceActual + 1) % listaLightbox.length;
      actualizarLightbox();
    });
    document.addEventListener('keydown', (e) => {
      if (!lightbox.classList.contains('open')) return;
      if (e.key === 'Escape') cerrarLightbox();
      if (e.key === 'ArrowLeft') lbPrev.click();
      if (e.key === 'ArrowRight') lbNext.click();
    });
  }

  // Adaptar navbar según tema claro/oscuro de la sección visible
  const sections = document.querySelectorAll('section[data-theme], main[data-theme]');
  function actualizarNavbarTema() {
    if (!navbar || !sections.length) return;
    const scrollPos = window.scrollY + 90;
    let temaActual = sections[0].getAttribute('data-theme') || 'dark';

    sections.forEach(sec => {
      if (scrollPos >= sec.offsetTop && scrollPos < sec.offsetTop + sec.offsetHeight) {
        temaActual = sec.getAttribute('data-theme') || temaActual;
      }
    });

    navbar.classList.toggle('light-mode', temaActual === 'light' || temaActual === 'warm');
  }

  window.addEventListener('scroll', actualizarNavbarTema, { passive: true });
  actualizarNavbarTema();

  // Animación Reveal al hacer scroll
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && revealEls.length) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    revealEls.forEach(el => observer.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('visible'));
  }

  // Formulario de contacto
  const contactForm = document.getElementById('contact-form');
  const formStatus = document.getElementById('form-status');
  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      const actionUrl = contactForm.getAttribute('action');
      // Si no tiene acción externa configurada, evita recargar y muestra mensaje útil
      if (!actionUrl || actionUrl.includes('tu-correo')) {
        e.preventDefault();
        if (formStatus) {
          formStatus.style.color = '#F2B705';
          formStatus.textContent = 'Solicitud lista. Configura el atributo action del formulario con tu correo o servicio de formularios para recibir envíos.';
        }
      }
    });
  }

  cargarCatalogo();
});