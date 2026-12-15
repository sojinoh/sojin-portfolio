// Estimated read time, counted from the page itself so it stays right as the copy changes.
// Words at 230 per minute, plus time to look at each image: 12 seconds for the first,
// one second less for each one after, never under 3 seconds.
// source is one element or a list of elements to count together.
function estimateReadMinutes(source) {
  const els = source instanceof Element ? [source] : [...source];
  let words = 0, images = 0;
  els.forEach(el => {
    words += (el.textContent.match(/\S+/g) || []).length;
    images += el.querySelectorAll('img').length + (el.tagName === 'IMG' ? 1 : 0);
  });
  let imageSeconds = 0;
  for (let i = 0; i < images; i++) imageSeconds += Math.max(3, 12 - i);
  return Math.max(1, Math.round(words / 230 + imageSeconds / 60));
}

// Fills a .glance-readtime row's label with "N min read" and shows the row.
function setReadTime(rowEl, source) {
  if (!rowEl || !source) return;
  rowEl.querySelector('.readtime-label').textContent = estimateReadMinutes(source) + ' min read';
  rowEl.hidden = false;
}
