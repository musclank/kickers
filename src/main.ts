import './style.css';

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector);
const $$ = <T extends HTMLElement>(selector: string) => Array.from(document.querySelectorAll<T>(selector));

const searchToggle = $('#search-toggle');
const searchPanel = $('#search-panel');
const searchInput = $('#site-search') as HTMLInputElement | null;
const menuToggle = $('#menu-toggle');
const nav = $('.main-nav');
const toast = $('#toast');
let toastTimer = 0;

function notify(message: string) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 3200);
}

searchToggle?.addEventListener('click', () => {
  if (!searchPanel) return;
  const opening = searchPanel.hidden;
  searchPanel.hidden = !opening;
  if (opening) searchInput?.focus();
});

searchInput?.addEventListener('keydown', (event: KeyboardEvent) => {
  if (event.key !== 'Enter') return;
  const query = searchInput.value.trim().toLowerCase();
  if (!query) return;
  const cards = $$('.news-card');
  let matches = 0;
  cards.forEach((card) => {
    const match = card.textContent?.toLowerCase().includes(query) ?? false;
    card.classList.toggle('search-hidden', !match);
    if (match) matches++;
  });
  $('#latest')?.scrollIntoView({ behavior: 'smooth' });
  notify(matches ? `${matches} editorial preview result(s) found.` : 'No matching preview stories. Live search will be available with the newsroom feed.');
  searchPanel!.hidden = true;
});

$$<HTMLButtonElement>('.filter').forEach((button) => {
  button.addEventListener('click', () => {
    const filter = button.dataset.filter ?? 'all';
    $$('.filter').forEach((item) => item.classList.toggle('active', item === button));
    $$('.news-card').forEach((card) => {
      const categoryMatch = filter === 'all' || card.dataset.category === filter;
      card.classList.toggle('filter-hidden', !categoryMatch);
      card.classList.remove('search-hidden');
    });
    if (searchInput) searchInput.value = '';
  });
});

menuToggle?.addEventListener('click', () => {
  const open = nav?.classList.toggle('open') ?? false;
  menuToggle.setAttribute('aria-expanded', String(open));
});

$$<HTMLAnchorElement>('.main-nav a').forEach((link) => {
  link.addEventListener('click', () => {
    nav?.classList.remove('open');
    menuToggle?.setAttribute('aria-expanded', 'false');
    $$('.main-nav a').forEach((item) => item.classList.toggle('active', item === link));
  });
});

$('#wallet-button')?.addEventListener('click', () => {
  notify('Wallet features are optional and are not enabled in this editorial preview.');
});

$$<HTMLAnchorElement>('.news-card a, .rail-story, .competition-grid a').forEach((link) => {
  link.addEventListener('click', (event) => {
    if (link.getAttribute('href') === '#newsroom') {
      event.preventDefault();
      notify('This is an editorial preview. Verified article publishing is being connected.');
    }
  });
});

const sections = $$<HTMLElement>('main section[id]');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const active = document.querySelector<HTMLAnchorElement>(`.main-nav a[href="#${entry.target.id}"]`);
      if (active) {
        $$('.main-nav a').forEach((link) => link.classList.toggle('active', link === active));
      }
    });
  }, { rootMargin: '-35% 0px -55% 0px' });
  sections.forEach((section) => observer.observe(section));
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && searchPanel && !searchPanel.hidden) {
    searchPanel.hidden = true;
    searchToggle?.focus();
  }
});

