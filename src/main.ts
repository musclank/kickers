import './style.css';

const menuToggle = document.querySelector<HTMLButtonElement>('#menu-toggle');
const nav = document.querySelector<HTMLElement>('#nav');
const copyButton = document.querySelector<HTMLButtonElement>('#copy-contract');
const copyStatus = document.querySelector<HTMLElement>('#copy-status');
const contract = document.querySelector<HTMLElement>('#contract-address');

menuToggle?.addEventListener('click', () => {
  const open = nav?.classList.toggle('open') ?? false;
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
});

nav?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    nav.classList.remove('open');
    menuToggle?.setAttribute('aria-expanded', 'false');
    menuToggle?.setAttribute('aria-label', 'Open navigation');
  });
});

copyButton?.addEventListener('click', async () => {
  const address = contract?.textContent?.trim();
  if (!address || !navigator.clipboard) {
    if (copyStatus) copyStatus.textContent = 'Copy is not available in this browser.';
    return;
  }
  try {
    await navigator.clipboard.writeText(address);
    if (copyStatus) copyStatus.textContent = 'Contract address copied.';
    copyButton.textContent = 'COPIED ✓';
  } catch {
    if (copyStatus) copyStatus.textContent = 'Copy failed. Select the address manually.';
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav?.classList.contains('open')) {
    nav.classList.remove('open');
    menuToggle?.setAttribute('aria-expanded', 'false');
    menuToggle?.focus();
  }
});

const marketStatus = document.querySelector<HTMLElement>('#market-status');
const marketUpdated = document.querySelector<HTMLElement>('#market-updated');
const refreshMarket = document.querySelector<HTMLButtonElement>('#refresh-market');
const marketFields = {
  price: document.querySelector<HTMLElement>('#market-price'),
  change: document.querySelector<HTMLElement>('#market-change'),
  volume: document.querySelector<HTMLElement>('#market-volume'),
  liquidity: document.querySelector<HTMLElement>('#market-liquidity'),
  txns: document.querySelector<HTMLElement>('#market-txns'),
  split: document.querySelector<HTMLElement>('#market-txn-split'),
};
const marketEndpoint = 'https://api.geckoterminal.com/api/v2/networks/robinhood/pools/0xcbdfea90430a30ee4469c9902e120a77e7c7e4711d5643671c1d1957f2f1ce27';
const money = (value: unknown) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: number >= 1000000 ? 'compact' : 'standard', maximumFractionDigits: number >= 1 ? 2 : 6 }).format(number);
};
const compact = (value: unknown) => {
  const number = Number(value);
  return Number.isFinite(number) ? new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(number) : '—';
};
async function loadMarketData() {
  if (refreshMarket) refreshMarket.disabled = true;
  if (marketStatus) {
    marketStatus.textContent = 'FETCHING LIVE POOL DATA';
    marketStatus.parentElement?.classList.remove('is-error');
  }
  try {
    const response = await fetch(marketEndpoint, { headers: { accept: 'application/json' }, cache: 'no-store' });
    if (!response.ok) throw new Error('Market data request failed');
    const payload = await response.json();
    const attributes = payload?.data?.attributes;
    if (!attributes) throw new Error('Pool data is unavailable');
    const changes = attributes.price_change_percentage ?? {};
    const volume = attributes.volume_usd ?? {};
    const transactions = attributes.transactions ?? {};
    const dayTransactions = transactions.h24 ?? {};
    const buys = Number(dayTransactions.buys ?? 0);
    const sells = Number(dayTransactions.sells ?? 0);
    const total = Number(dayTransactions.buys ?? 0) + Number(dayTransactions.sells ?? 0);
    if (marketFields.price) marketFields.price.textContent = money(attributes.base_token_price_usd);
    if (marketFields.change) {
      const change = Number(changes.h24);
      marketFields.change.textContent = Number.isFinite(change) ? `24H CHANGE · ${change > 0 ? '+' : ''}${change.toFixed(2)}%` : '24H CHANGE · —';
      marketFields.change.style.color = Number.isFinite(change) && change < 0 ? '#e8a15c' : 'var(--lime)';
    }
    if (marketFields.volume) marketFields.volume.textContent = money(volume.h24);
    if (marketFields.liquidity) marketFields.liquidity.textContent = money(attributes.reserve_in_usd);
    if (marketFields.txns) marketFields.txns.textContent = compact(total);
    if (marketFields.split) marketFields.split.textContent = `BUYS ${compact(buys)} · SELLS ${compact(sells)}`;
    if (marketStatus) marketStatus.textContent = 'LIVE DATA CONNECTED';
    if (marketUpdated) marketUpdated.textContent = `LAST UPDATED ${new Date().toLocaleString()}`;
  } catch (error) {
    if (marketStatus) {
      marketStatus.textContent = 'LIVE DATA TEMPORARILY UNAVAILABLE';
      marketStatus.parentElement?.classList.add('is-error');
    }
    if (marketUpdated) marketUpdated.textContent = 'RETRY OR OPEN THE FULL MARKET CHART';
  } finally {
    if (refreshMarket) refreshMarket.disabled = false;
  }
}
refreshMarket?.addEventListener('click', () => void loadMarketData());
if (marketStatus) void loadMarketData();


declare global {
  interface Window {
    VANTA?: { NET: (options: Record<string, unknown>) => { destroy: () => void } };
    THREE?: unknown;
  }
}
const atmosphere = document.querySelector<HTMLElement>('#hero-atmosphere');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (atmosphere && !reducedMotion && window.VANTA?.NET && window.THREE) {
  window.VANTA.NET({
    el: atmosphere,
    THREE: window.THREE,
    mouseControls: false,
    touchControls: false,
    gyroControls: false,
    minHeight: 320,
    minWidth: 320,
    scale: 1,
    scaleMobile: 0.75,
    color: 0xc7ff00,
    backgroundColor: 0x090b09,
    points: 7,
    maxDistance: 18,
    spacing: 22,
    showDots: true,
  });
}
