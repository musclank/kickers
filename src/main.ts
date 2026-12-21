import './style.css';

type NewsArticle = { title: string; description: string; url: string; image: string; publishedAt: string | null; source: string };
type Fixture = { fixture?: { date?: string; status?: { short?: string; long?: string } }; teams?: { home?: { name?: string }; away?: { name?: string } }; goals?: { home?: number | null; away?: number | null }; league?: { name?: string; country?: string } };

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector);
const $$ = <T extends HTMLElement>(selector: string) => Array.from(document.querySelectorAll<T>(selector));
const searchToggle = $('#search-toggle');
const searchPanel = $('#search-panel');
const searchInput = $('#site-search') as HTMLInputElement | null;
const menuToggle = $('#menu-toggle');
const nav = $('.main-nav');
const toast = $('#toast');
let toastTimer = 0;
let activeFilter = 'all';

function notify(message: string) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 3200);
}

function safeExternalUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch {
    return '';
  }
}

function formatDate(value: string | null) {
  if (!value) return 'RECENT';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'RECENT' : new Intl.DateTimeFormat('en', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(date).toUpperCase();
}

function renderNews(articles: NewsArticle[]) {
  const grid = $('#news-grid');
  if (!grid) return;
  grid.replaceChildren();
  if (!articles.length) {
    const empty = document.createElement('div');
    empty.className = 'feed-empty';
    empty.textContent = 'No verified articles are available from the connected provider right now.';
    grid.append(empty);
    return;
  }
  articles.forEach((item, index) => {
    const card = document.createElement('article');
    card.className = 'news-card live-news-card';
    card.dataset.category = 'world';
    const link = document.createElement('a');
    link.className = 'card-image';
    link.href = safeExternalUrl(item.url) || '#latest';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    const imageUrl = safeExternalUrl(item.image);
    if (imageUrl) {
      const image = document.createElement('img');
      image.src = imageUrl;
      image.alt = '';
      image.loading = index < 2 ? 'eager' : 'lazy';
      image.referrerPolicy = 'no-referrer';
      link.append(image);
    } else {
      const fallback = document.createElement('span');
      fallback.className = 'image-fallback';
      fallback.textContent = 'K.';
      link.append(fallback);
    }
    const label = document.createElement('span');
    label.className = 'image-label';
    label.textContent = 'VERIFIED NEWS';
    link.append(label);
    const body = document.createElement('div');
    body.className = 'card-body';
    const meta = document.createElement('div');
    meta.className = 'card-meta';
    const source = document.createElement('span');
    source.textContent = item.source || 'NEWS SOURCE';
    const published = document.createElement('span');
    published.textContent = formatDate(item.publishedAt);
    meta.append(source, published);
    const title = document.createElement('h3');
    title.textContent = item.title;
    const description = document.createElement('p');
    description.textContent = item.description || 'Open the original publisher for the full report.';
    const read = document.createElement('a');
    read.className = 'text-link';
    read.href = safeExternalUrl(item.url) || '#latest';
    read.target = '_blank';
    read.rel = 'noopener noreferrer';
    read.textContent = 'READ AT SOURCE ↗';
    body.append(meta, title, description, read);
    card.append(link, body);
    grid.append(card);
  });
  applyFilter(activeFilter);
}

function applyFilter(filter: string) {
  activeFilter = filter;
  $$('.filter').forEach((item) => item.classList.toggle('active', item.getAttribute('data-filter') === filter));
  $$('.news-card').forEach((card) => {
    const categoryMatch = filter === 'all' || card.dataset.category === filter;
    card.classList.toggle('filter-hidden', !categoryMatch);
    card.classList.remove('search-hidden');
  });
}

async function loadNews(query = 'football OR soccer') {
  const grid = $('#news-grid');
  if (grid) grid.setAttribute('aria-busy', 'true');
  try {
    const params = new URLSearchParams({ q: query, lang: 'en', max: '10' });
    const response = await fetch('/api/news?' + params.toString(), { headers: { Accept: 'application/json' } });
    const data = await response.json();
    if (!response.ok) {
      if (data.code === 'NEWS_PROVIDER_NOT_CONFIGURED') {
        const note = $('.preview-note');
        if (note) note.textContent = 'NEWS FEED NOT CONNECTED — add GNEWS_API_KEY in Vercel environment variables to publish sourced articles.';
      }
      return;
    }
    renderNews(Array.isArray(data.articles) ? data.articles : []);
    const note = $('.preview-note');
    if (note) note.textContent = 'LIVE NEWS METADATA · OPEN EACH STORY AT ITS ORIGINAL PUBLISHER.';
  } catch {
    notify('News feed is temporarily unavailable. Editorial preview remains visible.');
  } finally {
    if (grid) grid.removeAttribute('aria-busy');
  }
}

function renderFixtures(fixtures: Fixture[]) {
  const panel = $('.match-placeholder');
  if (!panel) return;
  panel.replaceChildren();
  const title = document.createElement('h3');
  title.textContent = 'MATCHDAY, AROUND THE WORLD.';
  panel.append(title);
  if (!fixtures.length) {
    const message = document.createElement('p');
    message.textContent = 'No live fixtures are currently being returned by the connected provider.';
    panel.append(message);
    return;
  }
  const list = document.createElement('div');
  list.className = 'fixture-list';
  fixtures.slice(0, 8).forEach((fixture) => {
    const row = document.createElement('div');
    row.className = 'fixture-row';
    const league = document.createElement('span');
    league.className = 'fixture-league';
    league.textContent = fixture.league?.name || fixture.league?.country || 'FOOTBALL';
    const teams = document.createElement('strong');
    teams.textContent = (fixture.teams?.home?.name || 'Home') + '  ' + (fixture.goals?.home ?? '-') + ' : ' + (fixture.goals?.away ?? '-') + '  ' + (fixture.teams?.away?.name || 'Away');
    const status = document.createElement('span');
    status.className = 'fixture-status';
    status.textContent = fixture.fixture?.status?.short || 'SCHEDULED';
    row.append(league, teams, status);
    list.append(row);
  });
  panel.append(list);
  const source = document.createElement('span');
  source.className = 'data-source';
  source.textContent = 'DATA: API-FOOTBALL · CHECK COMPETITION COVERAGE';
  panel.append(source);
}

async function loadFixtures() {
  try {
    const response = await fetch('/api/football?resource=fixtures&live=all', { headers: { Accept: 'application/json' } });
    const data = await response.json();
    if (!response.ok) {
      if (data.code === 'FOOTBALL_PROVIDER_NOT_CONFIGURED') {
        const status = $('.live-status');
        if (status) status.textContent = 'DATA NOT CONNECTED';
      }
      return;
    }
    renderFixtures(Array.isArray(data.response) ? data.response : []);
    const status = $('.live-status');
    if (status) status.textContent = 'PROVIDER CONNECTED';
  } catch {
    notify('Match data is temporarily unavailable.');
  }
}

searchToggle?.addEventListener('click', () => {
  if (!searchPanel) return;
  const opening = searchPanel.hidden;
  searchPanel.hidden = !opening;
  if (opening) searchInput?.focus();
});

searchInput?.addEventListener('keydown', (event: KeyboardEvent) => {
  if (event.key !== 'Enter') return;
  const query = searchInput.value.trim();
  if (!query) return;
  loadNews(query);
  $('#latest')?.scrollIntoView({ behavior: 'smooth' });
  searchPanel!.hidden = true;
});

$$<HTMLButtonElement>('.filter').forEach((button) => {
  button.addEventListener('click', () => {
    const filter = button.dataset.filter ?? 'all';
    if (filter === 'all') {
      applyFilter('all');
      if (searchInput) searchInput.value = '';
      return;
    }
    if (filter === 'world') {
      applyFilter('world');
      return;
    }
    notify('This category will be available when the newsroom taxonomy is connected to editorial publishing.');
    applyFilter(filter);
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
  notify('Wallet connection remains optional and is not enabled in this newsroom release.');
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

void loadNews();
void loadFixtures();
