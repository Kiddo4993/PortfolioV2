// Click a piece of art to see it larger. The <dialog> handles Escape,
// focus trapping and returning focus to the button that opened it.
(function () {
  const viewer = document.getElementById('viewer');
  const caption = document.getElementById('viewerCaption');
  if (!viewer || typeof viewer.showModal !== 'function') return;

  const img = document.createElement('img');
  viewer.insertBefore(img, caption);

  document.querySelectorAll('.work-view').forEach((button) => {
    button.addEventListener('click', () => {
      const source = button.querySelector('img');
      const title = button.closest('figure').querySelector('cite');
      img.src = source.currentSrc || source.src;
      img.alt = source.alt;
      caption.textContent = title ? title.textContent : '';
      viewer.showModal();
    });
  });

  // Clicking the empty wall around the picture closes it too.
  viewer.addEventListener('click', (event) => {
    if (event.target === viewer) viewer.close();
  });
})();
