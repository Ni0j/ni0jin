const portrait = document.querySelector('.about-portrait');
const caption = portrait.querySelector('.portrait-caption-typed');
const announcement = portrait.querySelector('figcaption [aria-live]');
const colorPortrait = portrait.querySelector('.about-portrait-color');
const stylizedPortrait = portrait.querySelector('img');
const message = 'i have also included photographic evidence that i am, in fact, capable of looking happy and approachable. :)';
portrait.querySelector('.portrait-caption-space').textContent = message;

function typeCaption() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    caption.textContent = announcement.textContent = message;
    return;
  }

  const start = performance.now();
  function type(now) {
    const length = Math.min(message.length, 1 + Math.floor((now - start) / 29));
    caption.textContent = message.slice(0, length);
    if (length < message.length) requestAnimationFrame(type);
    else announcement.textContent = message;
  }
  requestAnimationFrame(type);
}

Promise.all([
  colorPortrait.decode(),
  new Promise(resolve => setTimeout(resolve, 15000))
]).then(() => {
  portrait.classList.add('show-photo');
  stylizedPortrait.setAttribute('aria-hidden', 'true');
  colorPortrait.removeAttribute('aria-hidden');
  typeCaption();
}).catch(() => {
  // Keep the stylized portrait if the screenshot fails to load.
});
