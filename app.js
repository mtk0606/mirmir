const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('#main-nav');

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
  nav.classList.toggle('is-open', open);
}

menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

document.querySelectorAll('[data-select-service]').forEach(link => {
  link.addEventListener('click', () => {
    document.getElementById(link.dataset.selectService).open = true;
  });
});

const serviceVisual = document.querySelector('.services-visual');
const serviceCaption = document.querySelector('#service-photo-caption');

document.querySelectorAll('.service-accordion details').forEach(panel => {
  panel.addEventListener('toggle', () => {
    if (!panel.open) return;
    serviceVisual.dataset.activeService = panel.id;
    serviceCaption.textContent = panel.querySelector('summary').textContent.trim();
  });
});

const root = document.documentElement;
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const motionToggle = document.querySelector('#motion-toggle');
const visit = document.querySelector('.visit-steps');
const visitSteps = [...visit.querySelectorAll('li')];
const heroVisual = document.querySelector('.hero-visual');
const finePointer = matchMedia('(pointer: fine) and (hover: hover)');

function resetArtwork() {
  heroVisual.style.removeProperty('--art-x');
  heroVisual.style.removeProperty('--art-y');
}

heroVisual.addEventListener('pointermove', event => {
  if (!finePointer.matches || root.classList.contains('reduce-motion')) return;
  const bounds = heroVisual.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - 0.5;
  const y = (event.clientY - bounds.top) / bounds.height - 0.5;
  heroVisual.style.setProperty('--art-x', `${x * 20}px`);
  heroVisual.style.setProperty('--art-y', `${y * 15}px`);
}, { passive: true });
heroVisual.addEventListener('pointerleave', resetArtwork);

let manualReduction = false;

function syncMotionPreference() {
  const reduce = motionPreference.matches || manualReduction;
  root.classList.toggle('reduce-motion', reduce);
  if (reduce) resetArtwork();
  motionToggle.setAttribute('aria-pressed', String(reduce));
  motionToggle.disabled = motionPreference.matches;
  motionToggle.textContent = 'Hareketi azalt';
}

syncMotionPreference();
motionPreference.addEventListener('change', () => {
  syncMotionPreference();
  updateProgress();
});
motionToggle.addEventListener('click', () => {
  manualReduction = !manualReduction;
  syncMotionPreference();
  updateProgress();
});

const reveals = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  reveals.forEach(element => {
    if (element.getBoundingClientRect().top >= innerHeight) observer.observe(element);
  });
}

let progressFrame = 0;
function updateProgress() {
  progressFrame = 0;
  if (root.classList.contains('reduce-motion')) {
    visitSteps.forEach(step => step.classList.remove('is-current'));
    return;
  }
  const bounds = visit.getBoundingClientRect();
  const progress = Math.max(0, Math.min(1, (innerHeight * .83 - bounds.top) / bounds.height));
  visit.style.setProperty('--progress', progress);
  const railPosition = progress * bounds.height;
  const active = visitSteps.find(step => railPosition < step.offsetTop + step.offsetHeight) ?? visitSteps.at(-1);
  visitSteps.forEach(step => step.classList.toggle('is-current', step === active));
}

function queueProgress() {
  if (!progressFrame) progressFrame = requestAnimationFrame(updateProgress);
}

addEventListener('scroll', queueProgress, { passive: true });
addEventListener('resize', queueProgress);
updateProgress();

const dialog = document.querySelector('#appointment-dialog');
const form = document.querySelector('#appointment-form');
const start = document.querySelector('#appointment-start');
const result = document.querySelector('#appointment-result');
const summary = result.querySelector('.result-summary');
const done = document.querySelector('#result-done');

document.querySelectorAll('[data-book]').forEach(button => {
  button.addEventListener('click', () => {
    setMenu(false);
    start.hidden = false;
    result.hidden = true;
    dialog.showModal();
  });
});

dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
done.addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener('close', () => {
  form.reset();
  summary.replaceChildren();
});

form.addEventListener('submit', event => {
  event.preventDefault();
  const fields = new FormData(form);
  const name = fields.get('name').trim();
  const petName = fields.get('petName').trim();

  if (!name || !petName) {
    const field = form.elements.namedItem(name ? 'petName' : 'name');
    field.setCustomValidity('Lütfen bu alanı doldurun.');
    field.reportValidity();
    field.setCustomValidity('');
    return;
  }

  const rows = [
    ['Adınız', name],
    ['Dostunuz', petName + ' · ' + fields.get('pet')],
    ['Şehir', fields.get('city')],
    ['Ziyaret', fields.get('reason')],
  ];
  const note = fields.get('note').trim();
  if (note) rows.push(['Notunuz', note]);
  summary.replaceChildren(...rows.map(([label, value]) => {
    const row = document.createElement('div');
    const term = document.createElement('dt');
    const description = document.createElement('dd');
    term.textContent = label;
    description.textContent = value;
    row.append(term, description);
    return row;
  }));

  form.reset();
  start.hidden = true;
  result.hidden = false;
  dialog.scrollTop = 0;
  done.focus();
});
