import './style.css';

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector);
const $$ = <T extends HTMLElement>(selector: string) => Array.from(document.querySelectorAll<T>(selector));

const searchToggle = $('#search-toggle') as HTMLButtonElement | null;
const searchPanel = $('#search-panel');
const searchInput = $('#site-search') as HTMLInputElement | null;
const menuToggle = $('#menu-toggle') as HTMLButtonElement | null;
const nav = $('.main-nav');
const emptyResults = $('#empty-results');

function updateEmptyState() {
  const visibleCards = $$('.news-card').some((card) =>
    !card.classList.contains('filter-hidden') && !card.classList.contains('search-hidden')
  );
  if (emptyResults) emptyResults.hidden = visibleCards;
}

function filterStories(query: string) {
  const term = query.trim().toLocaleLowerCase();
  $$('.news-card, .rail-story').forEach((story) => {
    const matches = !term || (story.textContent || '').toLocaleLowerCase().includes(term);
    story.classList.toggle('search-hidden', !matches);
  });
  updateEmptyState();
}

function filterCategory(category: string) {
  $$('.filter').forEach((button) => {
    const active = button.getAttribute('data-filter') === category;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  $$('.news-card').forEach((card) => {
    const matches = category === 'all' || card.getAttribute('data-category') === category;
    card.classList.toggle('filter-hidden', !matches);
  });
  updateEmptyState();
}

searchToggle?.addEventListener('click', () => {
  if (!searchPanel) return;
  const isOpen = searchPanel.hidden;
  searchPanel.hidden = !isOpen;
  searchToggle.setAttribute('aria-expanded', String(isOpen));
  if (isOpen) searchInput?.focus();
});

searchInput?.addEventListener('input', () => filterStories(searchInput.value));

$$<HTMLButtonElement>('.filter').forEach((button) => {
  button.setAttribute('aria-pressed', String(button.classList.contains('active')));
  button.addEventListener('click', () => filterCategory(button.dataset.filter || 'all'));
});

menuToggle?.addEventListener('click', () => {
  const isOpen = nav?.classList.toggle('open') ?? false;
  menuToggle.setAttribute('aria-expanded', String(isOpen));
});

$$<HTMLAnchorElement>('.main-nav a').forEach((link) => {
  link.addEventListener('click', () => {
    nav?.classList.remove('open');
    menuToggle?.setAttribute('aria-expanded', 'false');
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
  if (event.key !== 'Escape') return;
  if (searchPanel && !searchPanel.hidden) {
    searchPanel.hidden = true;
    searchToggle?.setAttribute('aria-expanded', 'false');
    searchToggle?.focus();
  }
  if (nav?.classList.contains('open')) {
    nav.classList.remove('open');
    menuToggle?.setAttribute('aria-expanded', 'false');
    menuToggle?.focus();
  }
});
