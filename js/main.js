/* =========================================================
   TerraLabVet – Diagnóstico Animal
   Script principal (sem dependências)
   ========================================================= */
(() => {
  'use strict';

  const WHATSAPP_NUMBER = '5535991727201';
  const DESKTOP_BREAKPOINT = 1024;

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Ano no rodapé ---------- */
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Header: estado de rolagem e botão "voltar ao topo" ---------- */
  const header = $('#header');
  const toTopBtn = $('#toTop');

  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 24);
    toTopBtn.classList.toggle('is-visible', y > 700);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  toTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  });

  /* ---------- Menu mobile ---------- */
  const burger = $('#burger');
  const nav = $('#nav');
  const overlay = $('#navOverlay');
  const dropdownItem = $('.nav__item--dropdown');

  const setMenu = (open) => {
    burger.classList.toggle('is-open', open);
    nav.classList.toggle('is-open', open);
    overlay.classList.toggle('is-visible', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    document.body.classList.toggle('is-locked', open);
    if (!open && dropdownItem) dropdownItem.classList.remove('is-open');
  };

  burger.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  overlay.addEventListener('click', () => setMenu(false));

  // Links do menu fecham o painel; "Serviços" abre o submenu no mobile.
  $$('.nav a, .nav button').forEach((el) => {
    el.addEventListener('click', (event) => {
      const isMobile = window.innerWidth <= DESKTOP_BREAKPOINT;
      const isDropdownToggle = el.matches('.nav__item--dropdown > .nav__link');

      if (isMobile && isDropdownToggle) {
        event.preventDefault();
        dropdownItem.classList.toggle('is-open');
        return;
      }
      if (isMobile) setMenu(false);
    });
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > DESKTOP_BREAKPOINT && nav.classList.contains('is-open')) setMenu(false);
  });

  /* ---------- Link ativo conforme a seção visível ---------- */
  const sectionLinks = new Map(
    $$('.nav__list > li > a[href^="#"]').map((link) => [link.getAttribute('href').slice(1), link])
  );
  const sections = [...sectionLinks.keys()].map((id) => document.getElementById(id)).filter(Boolean);

  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          sectionLinks.forEach((link) => link.classList.remove('is-active'));
          sectionLinks.get(entry.target.id)?.classList.add('is-active');
        });
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    sections.forEach((section) => spy.observe(section));
  }

  /* ---------- Revelação ao rolar (fade + slide) ---------- */
  const revealEls = $$('.reveal');
  const showEl = (el) => el.classList.add('is-visible');

  if (!('IntersectionObserver' in window) || prefersReducedMotion) {
    revealEls.forEach(showEl);
  } else {
    revealEls.forEach((el) => {
      const step = Number(el.dataset.delay || 0);
      el.style.transitionDelay = `${Math.min(step, 8) * 70}ms`;
    });
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          showEl(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  }

  /* ---------- Contador da nota (5,0) ---------- */
  const ratingEl = $('.rating__value');
  if (ratingEl) {
    const target = Number(ratingEl.dataset.count || 5);
    const format = (value) => value.toFixed(1).replace('.', ',');

    const animateRating = () => {
      if (prefersReducedMotion) {
        ratingEl.textContent = format(target);
        return;
      }
      const duration = 1200;
      const start = performance.now();
      const tick = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        ratingEl.textContent = format(target * eased);
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    if ('IntersectionObserver' in window) {
      if (!prefersReducedMotion) ratingEl.textContent = format(0);
      const ratingObserver = new IntersectionObserver((entries, observer) => {
        if (entries[0].isIntersecting) {
          animateRating();
          observer.disconnect();
        }
      }, { threshold: 0.6 });
      ratingObserver.observe(ratingEl);
    } else {
      ratingEl.textContent = format(target);
    }
  }

  /* ---------- Cards de serviço: toque revela a descrição; clique duplo/Enter abre o agendamento ---------- */
  const serviceCards = $$('.service-card');
  const isTouch = window.matchMedia('(hover: none)').matches;

  serviceCards.forEach((card) => {
    card.addEventListener('click', () => {
      if (!isTouch) {
        openModal(card.querySelector('h3').textContent.trim());
        return;
      }
      const wasOpen = card.classList.contains('is-flipped');
      serviceCards.forEach((c) => c.classList.remove('is-flipped'));
      if (wasOpen) openModal(card.querySelector('h3').textContent.trim());
      else card.classList.add('is-flipped');
    });
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openModal(card.querySelector('h3').textContent.trim());
      }
    });
  });

  // Destaca o card ao escolher um serviço no submenu.
  $$('.dropdown a[data-service]').forEach((link) => {
    link.addEventListener('click', () => {
      const name = link.dataset.service;
      const card = serviceCards.find((c) => c.querySelector('h3').textContent.trim() === name);
      if (!card || prefersReducedMotion) return;
      setTimeout(() => {
        card.classList.add('is-flipped');
        setTimeout(() => card.classList.remove('is-flipped'), 2200);
      }, 500);
    });
  });

  /* ---------- Modal de agendamento ---------- */
  const modal = $('#modal');
  const form = $('#scheduleForm');
  const serviceSelect = $('#serviceSelect');
  const dateInput = $('#dateInput');
  let lastFocused = null;

  // Não permite escolher datas passadas.
  if (dateInput) {
    const today = new Date();
    today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    dateInput.min = today.toISOString().split('T')[0];
  }

  function openModal(serviceName = '') {
    lastFocused = document.activeElement;
    if (serviceName) {
      const match = [...serviceSelect.options].find((o) => o.textContent.trim() === serviceName);
      if (match) serviceSelect.value = match.value || match.textContent;
    }
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
    setTimeout(() => $('input[name="nome"]', modal).focus(), 80);
  }

  function closeModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (!nav.classList.contains('is-open')) document.body.classList.remove('is-locked');
    lastFocused?.focus?.();
  }

  $$('[data-open-modal]').forEach((btn) =>
    btn.addEventListener('click', () => {
      if (nav.classList.contains('is-open')) setMenu(false);
      openModal();
    })
  );
  $$('[data-close-modal]').forEach((el) => el.addEventListener('click', closeModal));

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (modal.classList.contains('is-open')) closeModal();
      else if (nav.classList.contains('is-open')) setMenu(false);
      return;
    }
    // Mantém o foco dentro do modal enquanto ele está aberto.
    if (event.key === 'Tab' && modal.classList.contains('is-open')) {
      const focusables = $$('button, input, select, textarea, a[href]', modal).filter((el) => !el.disabled);
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  /* ---------- Formulário: máscara, validação e envio via WhatsApp ---------- */
  const phoneInput = form.elements.telefone;

  phoneInput.addEventListener('input', () => {
    const digits = phoneInput.value.replace(/\D/g, '').slice(0, 11);
    let masked = digits;
    if (digits.length > 10) masked = digits.replace(/^(\d{2})(\d{5})(\d{4}).*/, '($1) $2-$3');
    else if (digits.length > 6) masked = digits.replace(/^(\d{2})(\d{4})(\d{0,4}).*/, '($1) $2-$3');
    else if (digits.length > 2) masked = digits.replace(/^(\d{2})(\d{0,5})/, '($1) $2');
    else if (digits.length > 0) masked = digits.replace(/^(\d*)/, '($1');
    phoneInput.value = masked;
  });

  const setFieldError = (input, hasError) => input.closest('.field').classList.toggle('has-error', hasError);

  const validateForm = () => {
    const nameOk = form.elements.nome.value.trim().length >= 2;
    const phoneOk = phoneInput.value.replace(/\D/g, '').length >= 10;
    const serviceOk = Boolean(serviceSelect.value);
    setFieldError(form.elements.nome, !nameOk);
    setFieldError(phoneInput, !phoneOk);
    setFieldError(serviceSelect, !serviceOk);
    return nameOk && phoneOk && serviceOk;
  };

  // Limpa o erro assim que o usuário corrige o campo.
  [form.elements.nome, phoneInput, serviceSelect].forEach((input) =>
    input.addEventListener('input', () => setFieldError(input, false))
  );

  const formatDate = (isoDate) => {
    if (!isoDate) return '';
    const [year, month, day] = isoDate.split('-');
    return `${day}/${month}/${year}`;
  };

  const buildMessage = () => {
    const field = (name) => form.elements[name].value.trim();
    const lines = [
      'Olá, TerraLabVet! Gostaria de agendar um atendimento.',
      '',
      `*Nome:* ${field('nome')}`,
      `*Telefone:* ${field('telefone')}`,
      field('pet') && `*Animal:* ${field('pet')}`,
      field('especie') && `*Espécie:* ${field('especie')}`,
      `*Serviço:* ${field('servico')}`,
      field('data') && `*Data de preferência:* ${formatDate(field('data'))}`,
      field('obs') && `*Observações:* ${field('obs')}`,
    ];
    return lines.filter((line) => line !== '' ? Boolean(line) : true).join('\n');
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!validateForm()) {
      form.querySelector('.has-error input, .has-error select')?.focus();
      return;
    }
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(buildMessage())}`;
    const popup = window.open(url, '_blank', 'noopener');
    // Se o navegador bloquear a nova aba, abre na mesma janela.
    if (!popup) window.location.href = url;
    form.reset();
    closeModal();
  });


  /* ---------- Horário de funcionamento: dia atual + status (fuso de Brasília) ---------- */
  const hoursEl = $('#hours');
  if (hoursEl) {
    const OPEN_MINUTES = 9 * 60;
    const CLOSE_MINUTES = 18 * 60;
    const OPEN_DAYS = [1, 2, 3, 4, 5]; // segunda a sexta

    const getBrasiliaNow = () => {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Sao_Paulo', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
      }).formatToParts(new Date());
      const get = (type) => parts.find((p) => p.type === type).value;
      const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
      return { day, minutes: Number(get('hour')) * 60 + Number(get('minute')) };
    };

    try {
      const { day, minutes } = getBrasiliaNow();
      $(`li[data-day="${day}"]`, hoursEl)?.classList.add('is-today');
      const isOpen = OPEN_DAYS.includes(day) && minutes >= OPEN_MINUTES && minutes < CLOSE_MINUTES;
      const status = $('#hoursStatus');
      status.textContent = isOpen ? 'Aberto agora' : 'Fechado agora';
      status.classList.add(isOpen ? 'is-open' : 'is-closed');
      status.hidden = false;
    } catch (error) {
      // Navegadores sem suporte a Intl/timeZone apenas não exibem o status.
    }
  }

  /* ---------- Imagens ausentes: remove tag quebrada sem poluir o console ---------- */
  $$('img[data-fallback]').forEach((img) => img.addEventListener('error', () => img.remove()));
})();
