// Sticky rail beside a case study listing each chapter's heading.
// The chapter you're reading gets a colored bar and bold text,
// and clicking a title jumps to that chapter.
function initChapterRail(descEl, railEl) {
  if (!descEl || !railEl) return;

  // Top-level sections only (skip any nested inside another section).
  const sections = [...descEl.querySelectorAll('.pd-section')]
    .filter(sec => !sec.parentElement.closest('.pd-section'));

  const slugify = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const used = new Set();
  const items = sections.map(sec => {
    // Use the heading the reader sees on the page, so the rail matches it word for word.
    const heading = sec.querySelector('.pd-chapter-title') || sec.querySelector('.pd-divider span');
    const label = ((heading && heading.textContent) || sec.dataset.chapter || '').replace(/\s+/g, ' ').trim();
    if (!label) return null;
    if (!sec.id) {
      let id = slugify(label) || 'chapter', n = 2;
      while (used.has(id) || document.getElementById(id)) id = slugify(label) + '-' + n++;
      sec.id = id;
    }
    used.add(sec.id);
    return { sec, label };
  }).filter(Boolean);

  // A rail isn't worth it for a short page.
  if (items.length < 3) return;

  const list = document.createElement('ol');
  list.className = 'pd-rail-list';
  items.forEach(item => {
    const li = document.createElement('li');
    li.className = 'pd-rail-item';
    const a = document.createElement('a');
    a.className = 'pd-rail-link';
    a.href = '#' + item.sec.id;
    a.textContent = item.label;
    a.addEventListener('click', e => {
      e.preventDefault();
      item.sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      history.replaceState(null, '', '#' + item.sec.id);
    });
    li.appendChild(a);
    list.appendChild(li);
    item.li = li;
  });
  railEl.innerHTML = '';
  railEl.appendChild(list);
  railEl.hidden = false;
  railEl.closest('.pd-body')?.classList.add('has-rail');

  // Current chapter = last one whose top has passed 30% down the viewport.
  // At the bottom of the page the last one wins, since a short final
  // chapter can never scroll that far up.
  let activeIndex = -1;
  let ticking = false;
  function update() {
    ticking = false;
    const line = window.innerHeight * 0.3;
    let current = 0;
    items.forEach((item, i) => { if (item.sec.getBoundingClientRect().top <= line) current = i; });
    // Only counts once you've scrolled, so a page that hasn't laid out yet
    // doesn't open with the last chapter selected.
    const atBottom = window.scrollY > 0 &&
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    if (atBottom) current = items.length - 1;
    if (current === activeIndex) return;
    activeIndex = current;
    items.forEach((item, i) => {
      item.li.classList.toggle('is-active', i === current);
      item.li.classList.toggle('is-done', i < current);
      const link = item.li.firstChild;
      if (i === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  // Images load in after the page opens and push chapters down, so re-check then too.
  if ('ResizeObserver' in window) new ResizeObserver(onScroll).observe(descEl);
  update();
}
