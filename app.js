let language = 'en';
const languageButton = document.getElementById('language');
const translatedElements = [...document.querySelectorAll('[data-en][data-zh]')];
// Preserve the formatted English text when switching back from Chinese.
translatedElements.forEach(element => { element.dataset.englishHtml = element.innerHTML; });
languageButton.addEventListener('click', () => {
  language = language === 'en' ? 'zh' : 'en';
  document.documentElement.lang = language === 'en' ? 'en' : 'zh-CN';
  translatedElements.forEach(element => {
    if (language === 'en') element.innerHTML = element.dataset.englishHtml;
    else element.textContent = element.dataset.zh;
  });
  languageButton.setAttribute('aria-label', language === 'en' ? 'Switch to Chinese' : '切换到英文');
  languageButton.innerHTML = language === 'en' ? '中文 <span>↔</span> EN' : 'EN <span>↔</span> 中文';
});

document.querySelectorAll('.bib-toggle').forEach(button => {
  button.addEventListener('click', () => {
    const panel = document.getElementById(button.getAttribute('aria-controls'));
    const expanded = button.getAttribute('aria-expanded') === 'true';
    button.setAttribute('aria-expanded', String(!expanded));
    panel.hidden = expanded;
    button.classList.toggle('is-active', !expanded);
    panel.classList.toggle('open', !expanded);
  });
});

document.querySelectorAll('.copy-bib').forEach(button => {
  button.addEventListener('click', async () => {
    const label = button.querySelector('.copy-label') || button;
    const citation = document.getElementById(button.dataset.target).textContent;
    try {
      await navigator.clipboard.writeText(citation);
      label.textContent = language === 'en' ? 'Copied' : '已复制';
      button.classList.add('copied');
    } catch {
      const range = document.createRange();
      range.selectNodeContents(document.getElementById(button.dataset.target));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      label.textContent = language === 'en' ? 'Press Ctrl/Cmd+C' : '请按 Ctrl/Cmd+C';
    }
    setTimeout(() => {
      label.textContent = language === 'en' ? label.dataset.en : label.dataset.zh;
      button.classList.remove('copied');
    }, 2400);
  });
});

document.querySelectorAll('.bib-close').forEach(button => {
  button.addEventListener('click', () => {
    const panel = button.closest('.bib-panel');
    const toggle = document.querySelector(`[aria-controls="${panel.id}"]`);
    panel.hidden = true;
    panel.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.classList.remove('is-active');
    toggle.focus({ preventScroll: true });
  });
});

const navigation = [...document.querySelectorAll('nav a')];
const sections = [...new Set(navigation.map(link => document.querySelector(link.getAttribute('href'))).filter(Boolean))]
  .sort((a, b) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
function updateNavigation() {
  const marker = window.scrollY + 160;
  let current = sections[0];
  sections.forEach(section => { if (section.getBoundingClientRect().top + window.scrollY <= marker) current = section; });
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = sections.at(-1);
  navigation.forEach(link => {
    const active = link.hash === '#' + current.id;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', updateNavigation, { passive: true });
window.addEventListener('resize', updateNavigation);
updateNavigation();

// Keep anchor highlighting dismissible without changing the URL or scroll position.
let highlightedAnchor = null;
function clearAnchorHighlight() {
  highlightedAnchor?.classList.remove('anchor-highlight');
  highlightedAnchor = null;
}
function highlightAnchor(hash = window.location.hash) {
  clearAnchorHighlight();
  let id;
  try { id = decodeURIComponent(hash.slice(1)); } catch { return; }
  const target = document.getElementById(id);
  if (!target?.matches('.bibliography > li, .news-list > li, .education-row')) return;
  highlightedAnchor = target;
  target.classList.add('anchor-highlight');
}
window.addEventListener('hashchange', () => highlightAnchor());
document.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (link) {
    if (link.matches('.in-page-link') && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      highlightAnchor(link.hash);
    }
    return;
  }
  if (event.target.closest('button, input, select, textarea, summary, dialog')) return;
  clearAnchorHighlight();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') clearAnchorHighlight();
});
highlightAnchor();

const figureDialog = document.getElementById('figure-dialog');
let expandedFigure = document.getElementById('figure-expanded');
const figureStatus = document.getElementById('figure-load-status');
let figureRequest = 0;
document.querySelectorAll('.figure-link').forEach(link => {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();

    // A fresh image element cannot keep painting the previous figure during loading.
    const request = ++figureRequest;
    const image = new Image();
    image.id = 'figure-expanded';
    image.alt = link.querySelector('img').alt;
    image.decoding = 'async';
    image.hidden = true;
    expandedFigure.removeAttribute('src');
    expandedFigure.replaceWith(image);
    expandedFigure = image;
    figureStatus.textContent = language === 'en' ? 'Loading figure…' : '正在加载图片…';
    figureStatus.hidden = false;
    figureDialog.classList.add('is-loading');
    figureDialog.setAttribute('aria-busy', 'true');
    if (!figureDialog.open) figureDialog.showModal();
    document.body.classList.add('figure-open');

    image.addEventListener('load', async () => {
      try { await image.decode(); } catch { /* The load event still supports older decoders. */ }
      if (request !== figureRequest || !figureDialog.open) return;
      figureDialog.classList.remove('is-loading');
      figureDialog.setAttribute('aria-busy', 'false');
      figureStatus.hidden = true;
      image.hidden = false;
    }, { once: true });
    image.addEventListener('error', () => {
      if (request !== figureRequest || !figureDialog.open) return;
      figureDialog.classList.remove('is-loading');
      figureDialog.setAttribute('aria-busy', 'false');
      figureStatus.textContent = language === 'en'
        ? 'Couldn’t load this figure. Please close and try again.'
        : '图片加载失败，请关闭后重试。';
    }, { once: true });
    image.src = link.href;
  });
});
figureDialog.querySelector('.figure-close').addEventListener('click', () => figureDialog.close());
figureDialog.addEventListener('click', event => { if (event.target === figureDialog) figureDialog.close(); });
figureDialog.addEventListener('close', () => {
  ++figureRequest;
  expandedFigure.hidden = true;
  expandedFigure.removeAttribute('src');
  figureDialog.classList.remove('is-loading');
  figureDialog.setAttribute('aria-busy', 'false');
  figureStatus.hidden = true;
  document.body.classList.remove('figure-open');
});

// Pending submissions retain their link styling without navigating.
document.querySelectorAll('.paper-placeholder-link').forEach(link => {
  link.addEventListener('click', event => event.preventDefault());
});

// Load the official counter after the page is usable, without a visible map.
if (document.getElementById('visitor-stats') && window.location.hostname === 'yhong7.github.io') {
  const installVisitorTracker = () => {
    if (document.getElementById('mapmyvisitors')) return;
    const container = document.createElement('div');
    container.id = 'mapmyvisitors-container';
    container.hidden = true;
    const tracker = document.createElement('script');
    tracker.id = 'mapmyvisitors';
    tracker.type = 'text/javascript';
    tracker.async = true;
    tracker.fetchPriority = 'low';
    tracker.referrerPolicy = 'strict-origin-when-cross-origin';
    tracker.src = 'https://mapmyvisitors.com/map.js?d=797PMRp4sbgyKqXnmbCBQykWBJkOC9WSWvxms4WyGq0&cl=ffffff&w=a';
    new MutationObserver(() => {
      const summary = container.querySelector('.mapmyvisitors-visitors')?.textContent.trim();
      const period = container.querySelector('.mapmyvisitors-date')?.textContent.trim();
      if (summary && /\d/.test(summary)) {
        document.getElementById('visitor-stats').title =
          `Visitor statistics · ${summary}${period ? ' · ' + period : ''}`;
      }
    }).observe(container, { childList: true, subtree: true, characterData: true });
    container.append(tracker);
    document.body.append(container);
  };
  if (document.readyState === 'complete') installVisitorTracker();
  else window.addEventListener('load', installVisitorTracker, { once: true });
}
