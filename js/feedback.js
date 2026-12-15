(function () {
  const toggleWrap = document.querySelector('.feedback-toggle-wrap');
  const toggle    = document.getElementById('feedback-toggle');
  const dismissBtn = document.getElementById('feedback-dismiss');
  const card      = document.getElementById('feedback-card');
  const closeBtn  = document.getElementById('feedback-close');
  const emojiRow  = document.getElementById('feedback-emojis');
  const quickRow  = document.getElementById('feedback-quick-replies');
  const textArea  = document.getElementById('feedback-text');
  const submitBtn = document.getElementById('feedback-submit');

  const HIDE_FOREVER_KEY = 'feedbackHiddenForever';

  if (localStorage.getItem(HIDE_FOREVER_KEY)) {
    toggleWrap.classList.add('hidden');
    return;
  }

  let selectedRating = null;

  // ── Vertical drag ──────────────────────────────────────────
  // The bubble can be dragged up or down. A short press still opens the card.
  // Its distance from the bottom of the screen is remembered across pages.
  const POS_KEY = 'feedbackBottomPx';
  const EDGE = 12;            // minimum gap from the top and bottom of the screen
  const DRAG_THRESHOLD = 5;   // pixels of movement before a press counts as a drag
  let bottomPx = null;
  let suppressClick = false;

  function clampBottom(px) {
    const h = toggleWrap.offsetHeight || 42;
    return Math.min(Math.max(px, EDGE), window.innerHeight - h - EDGE);
  }

  function applyBottom(px) {
    bottomPx = clampBottom(px);
    toggleWrap.style.bottom = bottomPx + 'px';
  }

  try {
    const saved = parseFloat(localStorage.getItem(POS_KEY));
    if (!isNaN(saved)) applyBottom(saved);
  } catch (e) { /* storage unavailable, keep the default spot */ }

  toggle.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    const startY = e.clientY;
    const startBottom = window.innerHeight - toggleWrap.getBoundingClientRect().bottom;
    let dragging = false;
    toggle.setPointerCapture(e.pointerId);

    function onMove(ev) {
      const dy = ev.clientY - startY;
      if (!dragging && Math.abs(dy) < DRAG_THRESHOLD) return;
      dragging = true;
      toggleWrap.classList.add('dragging');
      applyBottom(startBottom - dy);
    }

    function onUp() {
      toggle.removeEventListener('pointermove', onMove);
      toggle.removeEventListener('pointerup', onUp);
      toggle.removeEventListener('pointercancel', onUp);
      toggleWrap.classList.remove('dragging');
      if (dragging) {
        suppressClick = true;
        try { localStorage.setItem(POS_KEY, String(bottomPx)); } catch (err) {}
      }
    }

    toggle.addEventListener('pointermove', onMove);
    toggle.addEventListener('pointerup', onUp);
    toggle.addEventListener('pointercancel', onUp);
  });

  window.addEventListener('resize', () => {
    if (bottomPx !== null) applyBottom(bottomPx);
  });

  function showCard() {
    if (suppressClick) { suppressClick = false; return; }
    if (bottomPx !== null) {
      // Open the card at the bubble's height, kept fully on screen
      card.classList.remove('hidden');
      const maxBottom = window.innerHeight - card.offsetHeight - EDGE;
      card.style.bottom = Math.max(EDGE, Math.min(bottomPx, maxBottom)) + 'px';
    }
    card.classList.remove('hidden');
    toggle.classList.add('hidden');
  }

  function hideCard() {
    card.classList.add('hidden');
    toggle.classList.remove('hidden');
  }

  function dismissForSession() {
    sessionStorage.setItem('feedbackDismissed', '1');
  }

  toggle.addEventListener('click', showCard);

  dismissBtn.addEventListener('click', e => {
    e.stopPropagation();
    if (confirm('Hide the feedback button for good? You won\'t see it again on this site.')) {
      localStorage.setItem(HIDE_FOREVER_KEY, '1');
      toggleWrap.classList.add('hidden');
      card.classList.add('hidden');
    }
  });

  closeBtn.addEventListener('click', () => {
    hideCard();
    dismissForSession();
  });

  emojiRow.querySelectorAll('.feedback-emoji').forEach(btn => {
    btn.addEventListener('click', () => {
      emojiRow.querySelectorAll('.feedback-emoji').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedRating = btn.dataset.label;
      submitBtn.disabled = false;
    });
  });

  quickRow.querySelectorAll('.feedback-quick-reply').forEach(btn => {
    btn.addEventListener('click', () => {
      textArea.value = btn.textContent;
      textArea.focus();
    });
  });

  const WEB3FORMS_ACCESS_KEY = '45920915-ddf2-4afe-9697-1083c00e2e3a';

  submitBtn.addEventListener('click', () => {
    const note = textArea.value.trim();

    fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: WEB3FORMS_ACCESS_KEY,
        subject: 'Portfolio feedback: ' + (selectedRating || 'no rating'),
        from_name: 'Portfolio Feedback Widget',
        page: window.location.href,
        satisfaction: selectedRating || 'Not answered',
        message: note || '(nothing — just the rating!)',
      }),
    }).catch(err => console.error('Feedback submission failed:', err));

    card.innerHTML = '<div class="feedback-thanks">Thanks so much for sharing! 🙏💛</div>';
    dismissForSession();
    setTimeout(hideCard, 1800);
  });

  // Only opens when the visitor clicks the bubble. No auto popup.
  toggle.classList.remove('hidden');
})();
