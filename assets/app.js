/* ==========================================================================
   Brilliant International Solutions — Interactive Sliders & UI Controller
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initStickyHeader();
  initScrollReveal();
  initHeroSlider();
  initCarousels();
});

/* ---------- Sticky Header Scroll Shadow ---------- */
function initStickyHeader() {
  const header = document.querySelector('.header');
  if (!header) return;
  const onScroll = () => {
    header.classList.toggle('scrolled', window.scrollY > 16);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/* ---------- Scroll Reveal Animations ---------- */
function initScrollReveal() {
  const items = document.querySelectorAll('.reveal');
  if (!items.length) return;

  if (!('IntersectionObserver' in window)) {
    items.forEach(el => el.classList.add('visible'));
    return;
  }

  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
  );

  items.forEach(el => observer.observe(el));
}

/* ---------- Full-Width Hero Slider ---------- */
function initHeroSlider() {
  const slider = document.querySelector('[data-hero-slider]');
  if (!slider) return;

  const slides = Array.from(slider.querySelectorAll('.hero-slide'));
  const dotsWrap = slider.querySelector('.hero-dots');
  const prevBtn = slider.querySelector('[data-hero-prev]');
  const nextBtn = slider.querySelector('[data-hero-next]');
  const progressBar = slider.querySelector('.hero-progress');

  if (!slides.length) return;

  let current = 0;
  const intervalMs = 6000;
  let timer = null;
  let progressTimer = null;
  let startTime = Date.now();
  let isPaused = false;

  // Build pagination dots
  if (dotsWrap) {
    dotsWrap.innerHTML = '';
    slides.forEach((_, idx) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'hero-dot' + (idx === 0 ? ' active' : '');
      dot.setAttribute('aria-label', `Go to slide ${idx + 1}`);
      dot.addEventListener('click', () => goTo(idx));
      dotsWrap.appendChild(dot);
    });
  }

  const dots = dotsWrap ? Array.from(dotsWrap.querySelectorAll('.hero-dot')) : [];

  function goTo(index) {
    slides[current].classList.remove('active');
    if (dots[current]) dots[current].classList.remove('active');

    current = (index + slides.length) % slides.length;

    slides[current].classList.add('active');
    if (dots[current]) dots[current].classList.add('active');
    resetTimers();
  }

  function next() {
    goTo(current + 1);
  }

  function prev() {
    goTo(current - 1);
  }

  function resetTimers() {
    clearTimeout(timer);
    clearInterval(progressTimer);
    startTime = Date.now();
    if (progressBar) progressBar.style.width = '0%';

    if (isPaused) return;

    timer = setTimeout(next, intervalMs);
    if (progressBar) {
      progressTimer = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const pct = Math.min((elapsed / intervalMs) * 100, 100);
        progressBar.style.width = pct + '%';
      }, 60);
    }
  }

  if (prevBtn) prevBtn.addEventListener('click', prev);
  if (nextBtn) nextBtn.addEventListener('click', next);

  slider.addEventListener('mouseenter', () => {
    isPaused = true;
    clearTimeout(timer);
    clearInterval(progressTimer);
  });

  slider.addEventListener('mouseleave', () => {
    isPaused = false;
    resetTimers();
  });

  // Touch swipe support
  let touchStartX = 0;
  slider.addEventListener(
    'touchstart',
    e => {
      touchStartX = e.changedTouches[0].screenX;
    },
    { passive: true }
  );
  slider.addEventListener(
    'touchend',
    e => {
      const diff = e.changedTouches[0].screenX - touchStartX;
      if (Math.abs(diff) > 45) {
        diff < 0 ? next() : prev();
      }
    },
    { passive: true }
  );

  resetTimers();
}

/* ---------- Reusable Card Carousels ---------- */
function initCarousels() {
  const carousels = document.querySelectorAll('[data-carousel]');
  carousels.forEach(root => {
    const viewport = root.querySelector('.carousel');
    const track = root.querySelector('.carousel-track');
    const items = Array.from(root.querySelectorAll('.carousel-item'));
    const prevBtn = root.querySelector('[data-carousel-prev]');
    const nextBtn = root.querySelector('[data-carousel-next]');
    const dotsWrap = root.querySelector('.carousel-dots');
    const autoplay = root.dataset.autoplay === 'true';

    if (!viewport || !track || !items.length) return;

    let index = 0;
    let autoTimer = null;

    function getVisibleCount() {
      const first = items[0];
      if (first.classList.contains('one-up')) return 1;
      if (window.innerWidth <= 680) return 1;
      if (window.innerWidth <= 960 || first.classList.contains('two-up')) return 2;
      return 3;
    }

    function getMaxIndex() {
      return Math.max(0, items.length - getVisibleCount());
    }

    function buildDots() {
      if (!dotsWrap) return;
      const pages = getMaxIndex() + 1;
      dotsWrap.innerHTML = '';
      if (pages <= 1) return;

      for (let i = 0; i < pages; i++) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'carousel-dot' + (i === index ? ' active' : '');
        dot.setAttribute('aria-label', `Slide ${i + 1}`);
        dot.addEventListener('click', () => goTo(i));
        dotsWrap.appendChild(dot);
      }
    }

    function update() {
      const maxIndex = getMaxIndex();
      if (index > maxIndex) index = maxIndex;
      if (index < 0) index = 0;

      const gap = parseFloat(getComputedStyle(track).gap) || 0;
      const itemWidth = items[0].getBoundingClientRect().width;
      const offset = index * (itemWidth + gap);
      track.style.transform = `translate3d(-${offset}px, 0, 0)`;

      if (dotsWrap) {
        const dots = dotsWrap.querySelectorAll('.carousel-dot');
        dots.forEach((d, i) => d.classList.toggle('active', i === index));
      }

      if (prevBtn) prevBtn.disabled = false;
      if (nextBtn) nextBtn.disabled = false;
    }

    function goTo(newIndex) {
      const maxIndex = getMaxIndex();
      if (newIndex > maxIndex) {
        index = 0;
      } else if (newIndex < 0) {
        index = maxIndex;
      } else {
        index = newIndex;
      }
      update();
      restartAuto();
    }

    function restartAuto() {
      if (!autoplay) return;
      clearInterval(autoTimer);
      autoTimer = setInterval(() => goTo(index + 1), 4800);
    }

    if (prevBtn) prevBtn.addEventListener('click', () => goTo(index - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => goTo(index + 1));

    root.addEventListener('mouseenter', () => clearInterval(autoTimer));
    root.addEventListener('mouseleave', restartAuto);

    // Touch swipe
    let startX = 0;
    viewport.addEventListener(
      'touchstart',
      e => {
        startX = e.changedTouches[0].screenX;
      },
      { passive: true }
    );
    viewport.addEventListener(
      'touchend',
      e => {
        const diff = e.changedTouches[0].screenX - startX;
        if (Math.abs(diff) > 40) {
          goTo(diff < 0 ? index + 1 : index - 1);
        }
      },
      { passive: true }
    );

    window.addEventListener('resize', () => {
      buildDots();
      update();
    });

    buildDots();
    update();
    restartAuto();
  });
}


/* ---------- Interactive Tabs, FAQ Accordion, Roadmap & Back-to-Top ---------- */
document.addEventListener('DOMContentLoaded', () => {
  initSectorTabs();
  initFaqAccordion();
  initRoadmapCards();
  initBackToTop();
});

function initSectorTabs() {
  const tabRoots = document.querySelectorAll('[data-tabs]');
  tabRoots.forEach(root => {
    const btns = root.querySelectorAll('[data-tab-target]');
    const panels = root.querySelectorAll('[data-tab-panel]');
    if (!btns.length || !panels.length) return;

    btns.forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.tabTarget;
        btns.forEach(b => b.classList.toggle('active', b === btn));
        panels.forEach(p => p.classList.toggle('active', p.dataset.tabPanel === target));
      });
    });
  });
}

function initFaqAccordion() {
  const items = document.querySelectorAll('.faq-item');
  items.forEach(item => {
    const btn = item.querySelector('.faq-q');
    const body = item.querySelector('.faq-a');
    if (!btn || !body) return;

    btn.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');
      items.forEach(other => {
        other.classList.remove('open');
        const otherBody = other.querySelector('.faq-a');
        if (otherBody) otherBody.style.maxHeight = null;
      });
      if (!isOpen) {
        item.classList.add('open');
        body.style.maxHeight = body.scrollHeight + 'px';
      }
    });
  });
}

function initRoadmapCards() {
  const cards = document.querySelectorAll('.roadmap-card');
  cards.forEach(card => {
    card.addEventListener('click', () => {
      cards.forEach(c => c.classList.remove('active'));
      card.classList.add('active');
    });
  });
}

function initBackToTop() {
  const btn = document.querySelector('.back-top');
  if (!btn) return;
  window.addEventListener(
    'scroll',
    () => {
      btn.classList.toggle('visible', window.scrollY > 420);
    },
    { passive: true }
  );
  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}


/* ---------- Clickable Visual Card Detail Modal ---------- */
document.addEventListener('DOMContentLoaded', () => {
  initDetailModal();
});

function initDetailModal() {
  const triggers = document.querySelectorAll('[data-detail-card]');
  const modal = document.getElementById('detail-modal');
  if (!triggers.length || !modal) return;

  const imgEl = modal.querySelector('[data-modal-img]');
  const tagEl = modal.querySelector('[data-modal-tag]');
  const titleEl = modal.querySelector('[data-modal-title]');
  const descEl = modal.querySelector('[data-modal-desc]');
  const listEl = modal.querySelector('[data-modal-list]');
  const closeBtn = modal.querySelector('.detail-close');

  triggers.forEach(card => {
    card.addEventListener('click', () => {
      const img = card.dataset.img || '';
      const tag = card.dataset.tag || 'Solution';
      const title = card.dataset.title || '';
      const desc = card.dataset.desc || '';
      const points = (card.dataset.points || '').split('|').filter(Boolean);

      if (imgEl) imgEl.style.backgroundImage = `url('${img}')`;
      if (tagEl) tagEl.textContent = tag;
      if (titleEl) titleEl.textContent = title;
      if (descEl) descEl.textContent = desc;
      if (listEl) {
        listEl.innerHTML = points.map(p => `<li>${p}</li>`).join('');
      }

      modal.classList.add('open');
      document.body.style.overflow = 'hidden';
    });
  });

  const closeModal = () => {
    modal.classList.remove('open');
    document.body.style.overflow = '';
  };

  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', e => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal.classList.contains('open')) closeModal();
  });
}


/* ---------- AI Agent ("Let's Chat") Popup Controller ---------- */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAiChat);
} else {
  initAiChat();
}

// Bulletproof delegated click handler so Let's chat & Live chat always toggle
document.addEventListener('click', e => {
  const fabBtn = e.target.closest('#chat-fab');
  const openTrigger = e.target.closest('[data-open-chat]');
  const closeBtn = e.target.closest('#chat-close');
  const box = document.getElementById('chat-box');
  const input = document.getElementById('chat-input');

  if (!box) return;

  if (fabBtn) {
    e.preventDefault();
    box.classList.toggle('open');
    if (box.classList.contains('open') && input) input.focus();
  } else if (openTrigger) {
    e.preventDefault();
    box.classList.add('open');
    if (input) input.focus();
  } else if (closeBtn) {
    e.preventDefault();
    box.classList.remove('open');
  }
});

function initAiChat() {
  // Auto-inject chatbot on inner pages if not already in HTML
  if (!document.getElementById('chat-fab')) {
    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
      <div id="chat-box" class="chat-box" role="dialog" aria-label="BIS AI Assistant">
        <div class="chat-head">
          <div>
            <strong>BIS Assistant</strong>
            <small>Instant Answers · No Backend Needed</small>
          </div>
          <button type="button" id="chat-close" class="chat-close" aria-label="Close chat">×</button>
        </div>
        <div id="chat-messages" class="chat-messages">
          <div class="chat-msg bot">Hello! Welcome to Brilliant International Solutions (BIS). Choose a question below or type your own.</div>
        </div>
        <div class="chat-quick">
          <button type="button" class="chat-chip">What services do you offer?</button>
          <button type="button" class="chat-chip">AI &amp; Robotics Labs</button>
          <button type="button" class="chat-chip">MoE Facilities &amp; Safety</button>
          <button type="button" class="chat-chip">BIS Academy &amp; Store</button>
          <button type="button" class="chat-chip">4-Stage Approach</button>
          <button type="button" class="chat-chip">Book Free Consultation</button>
        </div>
        <form id="chat-form" class="chat-form">
          <input id="chat-input" type="text" placeholder="Ask a question..." autocomplete="off">
          <button type="submit">Send</button>
        </form>
      </div>
      <button type="button" id="chat-fab" class="chat-fab" aria-label="Let's chat with BIS Assistant">
        <span class="chat-dot"></span>
        <span>💬 Let’s chat</span>
      </button>
    `;
    document.body.appendChild(wrapper);
  }

  const fab = document.getElementById('chat-fab');
  const box = document.getElementById('chat-box');
  const form = document.getElementById('chat-form');
  const input = document.getElementById('chat-input');
  const msgs = document.getElementById('chat-messages');
  const quickWrap = box ? box.querySelector('.chat-quick') : null;

  if (!fab || !box) return;

  // Ensure all 6 predefined chips are available on index.html too
  if (quickWrap) {
    quickWrap.innerHTML = `
      <button type="button" class="chat-chip">What services do you offer?</button>
      <button type="button" class="chat-chip">AI &amp; Robotics Labs</button>
      <button type="button" class="chat-chip">MoE Facilities &amp; Safety</button>
      <button type="button" class="chat-chip">BIS Academy &amp; Store</button>
      <button type="button" class="chat-chip">4-Stage Approach</button>
      <button type="button" class="chat-chip">Book Free Consultation</button>
    `;
  }

  const CHAT_QA = [
    {
      keys: ['what services', 'service', 'offer', 'solutions'],
      answer: 'BIS offers AI & Robotics Consulting, AI-Compliant Facilities Management, Campus Operations & Sourcing, School Events & Dome Shows, BIS Learning Hub-Store, and Special Needs Resources.',
      link: { href: 'services.html', label: 'View All Services →' }
    },
    {
      keys: ['robot', 'ai', 'lab', 'smart classroom', 'prompt'],
      answer: 'We align AI & Robotics curricula, budgets, experimental robotics labs, smart classrooms, and object-oriented prompting for IB, American, and national schools.',
      link: { href: 'services.html#catalogue', label: 'Explore AI & Lab Kits →' }
    },
    {
      keys: ['facilit', 'moe', 'clean', 'hygiene', 'safety', 'transport', 'bus'],
      answer: 'Our Facilities & Campus Support meets MoE accreditation standards with modern hygiene, AI-enabled campus safety, and an integrated AI student transportation tracking loop.',
      link: { href: 'services.html#logistics', label: 'See Campus & Transport →' }
    },
    {
      keys: ['academy', 'hub', 'store', 'course', 'book', 'lms', 'parent', 'student'],
      answer: 'BIS Academy (Limitless LMS) offers self-paced & instructor-led AI courses, interactive assessments, and a Book Library & Store for individuals and bulk school orders.',
      link: { href: 'steam.html', label: 'Visit BIS Academy →' }
    },
    {
      keys: ['approach', 'stage', 'method', 'elevation', 'how'],
      answer: 'Our BIS Elevation methodology follows 4 stages: 1) Engage & Diagnostic Evaluation, 2) Tailored Blueprinting, 3) Hands-On Implementation, and 4) Continuous Measurement.',
      link: { href: 'about.html#methodology', label: 'Read Our Approach →' }
    },
    {
      keys: ['consult', 'book', 'assess', 'free', 'price', 'cost', 'contact', 'location', 'where'],
      answer: 'You can schedule a free school consultation or claim a complimentary assessment for your school or learner in Eastern Region, KSA.',
      link: { href: 'contact.html#consultation-form', label: 'Book Free Consultation →' }
    },
    {
      keys: ['hi', 'hello', 'hey', 'salam', 'marhaba'],
      answer: 'Hello! Welcome to Brilliant International Solutions (BIS). Tap any topic above or ask about our AI Labs, School Services, BIS Academy, or Free Assessment.'
    }
  ];

  function addMessage(text, who, link) {
    if (!msgs) return null;
    const div = document.createElement('div');
    div.className = `chat-msg ${who}`;
    div.textContent = text;
    if (link) {
      const a = document.createElement('a');
      a.href = link.href;
      a.textContent = link.label;
      a.style.cssText = 'display:block;margin-top:6px;font-weight:700;color:var(--primary);text-decoration:underline;';
      div.appendChild(a);
    }
    msgs.appendChild(div);
    msgs.scrollTop = msgs.scrollHeight;
    return div;
  }

  function findAnswer(query) {
    const q = query.toLowerCase();
    for (const item of CHAT_QA) {
      if (item.keys.some(k => q.includes(k))) {
        return item;
      }
    }
    return {
      answer: 'Thanks for asking! I can help with BIS Services, AI & Robotics Labs, MoE Facilities, BIS Academy & Store, Our 4-Stage Approach, or Free Consultations.',
      link: { href: 'contact.html#consultation-form', label: 'Talk to Our Experts →' }
    };
  }

  function handleUserQuery(text) {
    addMessage(text, 'user');
    const typing = addMessage('Typing...', 'bot typing');
    setTimeout(() => {
      if (typing) typing.remove();
      const res = findAnswer(text);
      addMessage(res.answer, 'bot', res.link);
    }, 350);
  }

  box.querySelectorAll('.chat-chip').forEach(chip => {
    chip.addEventListener('click', () => handleUserQuery(chip.textContent.trim()));
  });

  if (form && input) {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const val = input.value.trim();
      if (!val) return;
      input.value = '';
      handleUserQuery(val);
    });
  }
}


/* ---------- Consultation Form Validation, Loading & Status Alerts ---------- */
document.addEventListener('DOMContentLoaded', () => {
  initConsultationForm();
});

function initConsultationForm() {
  const form = document.getElementById('consultation-form-el');
  if (!form) return;

  const submitBtn = form.querySelector('button[type="submit"]');
  const successAlert = document.getElementById('form-success');
  const errorAlert = document.getElementById('form-error');
  const fields = form.querySelectorAll('.field');

  function clearAlerts() {
    if (successAlert) successAlert.classList.remove('show');
    if (errorAlert) errorAlert.classList.remove('show');
    fields.forEach(f => f.classList.remove('has-error'));
  }

  fields.forEach(f => {
    const input = f.querySelector('input, select, textarea');
    if (input) {
      input.addEventListener('input', () => f.classList.remove('has-error'));
    }
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    clearAlerts();

    let valid = true;
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    fields.forEach(f => {
      const input = f.querySelector('input, select, textarea');
      if (!input) return;
      const val = input.value.trim();

      if (input.hasAttribute('required') && !val) {
        f.classList.add('has-error');
        valid = false;
      } else if (input.type === 'email' && val && !emailPattern.test(val)) {
        f.classList.add('has-error');
        valid = false;
      }
    });

    if (!valid) {
      if (errorAlert) errorAlert.classList.add('show');
      const firstInvalid = form.querySelector('.field.has-error input, .field.has-error select');
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    // Show loading indicator on submit button
    const originalHtml = submitBtn.innerHTML;
    submitBtn.classList.add('loading');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Sending Request...</span>';

    setTimeout(() => {
      submitBtn.classList.remove('loading');
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalHtml;
      form.reset();
      if (successAlert) successAlert.classList.add('show');
    }, 900);
  });
}


/* ---------- Top Scroll Progress Bar & Topbar Live Chat Trigger ---------- */
document.addEventListener('DOMContentLoaded', () => {
  initScrollProgress();
  initTopbarChat();
});

function initScrollProgress() {
  const bar = document.createElement('div');
  bar.className = 'scroll-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.prepend(bar);

  const update = () => {
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const pct = max > 0 ? Math.min((window.scrollY / max) * 100, 100) : 0;
    bar.style.width = pct + '%';
  };

  window.addEventListener('scroll', update, { passive: true });
  update();
}

function initTopbarChat() {
  document.querySelectorAll('[data-open-chat]').forEach(el => {
    el.addEventListener('click', e => {
      e.preventDefault();
      const box = document.getElementById('chat-box');
      const input = document.getElementById('chat-input');
      if (box) {
        box.classList.add('open');
        if (input) input.focus();
      }
    });
  });
}
