// Everything here is progressive: without JavaScript the page is complete,
// and with reduced motion nothing moves (the CSS only animates under
// prefers-reduced-motion: no-preference).
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  // ---------- Art is unveiled once as it comes onto the wall ----------
  const pieces = document.querySelectorAll('.work:not(.work--hero)');
  pieces.forEach((piece) => piece.classList.add('reveal'));
  if ('IntersectionObserver' in window) {
    const seen = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        seen.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    pieces.forEach((piece) => seen.observe(piece));
  } else {
    pieces.forEach((piece) => piece.classList.add('is-in'));
  }

  // ---------- Read-along: wrap each word so it can ink in ----------
  document.querySelectorAll('.read').forEach((para) => {
    const walker = document.createTreeWalker(para, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    texts.forEach((node) => {
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.append(part); return; }
        const word = document.createElement('span');
        word.className = 'w';
        word.textContent = part;
        frag.append(word);
      });
      node.replaceWith(frag);
    });
  });

  // ---------- A hairline in the nav slides to the section you're in ----------
  const nav = document.querySelector('.masthead nav');
  const mark = nav && nav.querySelector('.nav-mark');
  if (mark && 'IntersectionObserver' in window) {
    const links = new Map([...nav.querySelectorAll('a')].map((a) => [a.hash.slice(1), a]));
    const visible = new Set();
    const place = () => {
      const id = [...links.keys()].find((key) => visible.has(key));
      const link = id && links.get(id);
      if (!link) { mark.classList.remove('is-on'); return; }
      mark.style.setProperty('--x', `${link.offsetLeft}px`);
      mark.style.setProperty('--w', link.offsetWidth);
      mark.classList.add('is-on');
    };
    const watch = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id)));
      place();
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach((_, id) => { const section = document.getElementById(id); if (section) watch.observe(section); });
    addEventListener('resize', place);
  }

  // ---------- Copy the terminal command ----------
  document.querySelectorAll('[data-copy]').forEach((button) => {
    button.addEventListener('click', async () => {
      const text = document.getElementById(button.dataset.copy).textContent;
      try {
        await navigator.clipboard.writeText(text);
        button.textContent = 'Copied';
      } catch {
        getSelection().selectAllChildren(document.getElementById(button.dataset.copy));
        button.textContent = 'Selected';
      }
      clearTimeout(button.reset);
      button.reset = setTimeout(() => { button.textContent = 'Copy'; }, 1600);
    });
  });

  // ---------- The artwork viewer ----------
  // Clicking a piece makes the picture itself fly from the wall into the
  // viewer (a view transition), and back to its place on close. The <dialog>
  // handles Escape, focus trapping and returning focus to the button.
  const viewer = document.getElementById('viewer');
  const caption = document.getElementById('viewerCaption');
  if (!viewer || typeof viewer.showModal !== 'function') return;

  const big = document.createElement('img');
  viewer.insertBefore(big, caption);
  const shared = () => 'startViewTransition' in document && !reduce.matches;
  let from = null; // the <img> on the wall that is open

  function open(button) {
    const source = button.querySelector('img');
    const title = button.closest('figure').querySelector('cite');
    big.src = source.currentSrc || source.src;
    big.alt = source.alt;
    caption.textContent = title ? title.textContent : '';
    from = source;
    if (!shared()) { viewer.classList.remove('is-shared'); viewer.showModal(); return; }
    viewer.classList.add('is-shared');
    source.style.viewTransitionName = 'art';
    document.startViewTransition(() => {
      source.style.viewTransitionName = '';
      big.style.viewTransitionName = 'art';
      viewer.showModal();
    });
  }

  function close() {
    if (!viewer.open) return;
    if (!shared() || !from) { viewer.close(); return; }
    document.documentElement.classList.add('closing');
    const done = document.startViewTransition(() => {
      big.style.viewTransitionName = '';
      from.style.viewTransitionName = 'art';
      viewer.close();
    });
    done.finished.finally(() => {
      if (from) from.style.viewTransitionName = '';
      document.documentElement.classList.remove('closing');
    });
  }

  document.querySelectorAll('.work-view').forEach((button) => {
    button.addEventListener('click', () => open(button));
  });
  // Escape, the Close button and the empty wall around the picture all
  // close it the same way, so the picture always flies back.
  viewer.addEventListener('cancel', (event) => { event.preventDefault(); close(); });
  viewer.querySelector('form').addEventListener('submit', (event) => { event.preventDefault(); close(); });
  viewer.addEventListener('click', (event) => { if (event.target === viewer) close(); });
})();
