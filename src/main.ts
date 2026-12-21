import './style.css';

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector);
const $$ = <T extends HTMLElement>(selector: string) => Array.from(document.querySelectorAll<T>(selector));

const searchToggle = $('#search-toggle');
const searchPanel = $('#search-panel');
const searchInput = $('#site-search') as HTMLInputElement | null;
const menuToggle = $('#menu-toggle');
const nav = $('.main-nav');

function filterStories(query: string) {
  const term = query.trim().toLocaleLowerCase();
  $$('.news-card, .rail-story').forEach((story) => {
    const matches = !term || story.textContent?.toLocaleLowerCase().includes(term);
    story.classList.toggle('search-hidden', !matches);
  });
}

function filterCategory(category: string) {
  $$('.filter').forEach((button) => button.classList.toggle('active', button.getAttribute('data-filter') === category));
  $$('.news-card').forEach((card) => {
    const matches = category === 'all' || card.getAttribute('data-category') === category;
    card.classList.toggle('filter-hidden', !matches);
  });
}

searchToggle?.addEventListener('click', () => {
  if (!searchPanel) return;
  searchPanel.hidden = !searchPanel.hidden;
  if (!searchPanel.hidden) searchInput?.focus();
});

searchInput?.addEventListener('input', () => filterStories(searchInput.value));
searchInput?.addEventListener('keydown', (event: KeyboardEvent) => {
  if (event.key === 'Escape') {
    searchPanel!.hidden = true;
    searchToggle?.focus();
  }
});

$$<HTMLButtonElement>('.filter').forEach((button) => {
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
    $$('.main-nav a').forEach((item) => item.classList.toggle('active', item === link));
  });
});

const sections = $$<HTMLElement>('main section[id]');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const active = document.querySelector<HTMLAnchorElement>(`.main-nav a[href="#${entry.target.id}"]`);
      if (active) $$('.main-nav a').forEach((link) => link.classList.toggle('active', link === active));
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
