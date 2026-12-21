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