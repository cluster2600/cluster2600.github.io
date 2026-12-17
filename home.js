const menu = document.querySelector('.menu');
const navigation = document.querySelector('#navigation');
menu.hidden = false;

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
}

menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') === 'false'));
navigation.addEventListener('click', () => setMenu(false));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

const movie = document.querySelector('#profileFilm');
const play = document.querySelector('#filmSoundBtn');
const language = document.querySelector('#filmLanguage');
const quality = document.querySelector('#filmQuality');
const transcript = document.querySelector('#transcript');
const statusLine = document.querySelector('#filmStatus');
document.querySelector('.options').hidden = false;

if (navigator.connection?.saveData || matchMedia('(max-width: 800px)').matches) {
  quality.value = '720';
}

function updateLinks() {
  const lang = language.value;
  const suffix = quality.value === '720' ? '-720' : '';
  play.href = 'assets/video/friday-' + lang + suffix + '.mp4';
  play.setAttribute('aria-label', 'Play Friday at Noon in ' + (lang === 'fr' ? 'French' : 'English'));
  transcript.href = 'film.html#' + lang;
}

function loadMovie(time, resume) {
  statusLine.textContent = '';
  movie.src = play.href;
  movie.lang = language.value;
  movie.preload = 'metadata';
  movie.onloadedmetadata = () => {
    if (time > 0) movie.currentTime = time;
  };
  if (resume) {
    movie.play().catch(error => {
      if (error.name === 'NotAllowedError') statusLine.textContent = 'Press play in the video controls to continue.';
    });
  }
}

movie.addEventListener('error', () => {
  statusLine.textContent = 'Playback unavailable. Try another resolution or read the transcript.';
});

function changeVersion() {
  updateLinks();
  if (!movie.hidden) loadMovie(movie.ended ? 0 : movie.currentTime, !movie.paused);
}

language.addEventListener('change', changeVersion);
quality.addEventListener('change', changeVersion);
play.addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  play.hidden = true;
  movie.hidden = false;
  loadMovie(0, true);
  movie.focus({ preventScroll: true });
});

updateLinks();
