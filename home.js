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
const languages = document.querySelectorAll('#filmLanguage button');
const quality = document.querySelector('#filmQuality');
const transcript = document.querySelector('#transcript');
const statusLine = document.querySelector('#filmStatus');
const title = document.querySelector('#film-title');
const credit = document.querySelector('#film .credit');
const other = document.querySelector('#other-film');
const params = new URLSearchParams(location.search);
const films = {
  portrait: {
    en: ['The Other Side of the Screen', 'Career portrait'],
    fr: ['De l’autre côté de l’écran', 'Mon parcours'],
    duration: '1:20', transcript: 'portrait.html'
  },
  friday: {
    en: ['Friday at Noon', 'The 160 TB recovery'],
    fr: ['Vendredi midi', 'La restauration de 160 To'],
    duration: '1:05', transcript: 'film.html'
  }
};
let film = params.get('film') === 'friday' ? 'friday' : 'portrait';
let lang = (params.get('lang') || navigator.language).startsWith('fr') ? 'fr' : 'en';

if (navigator.connection?.saveData || matchMedia('(max-width: 800px)').matches) {
  quality.value = '720';
}

function updateLinks() {
  const french = lang === 'fr';
  const next = film === 'portrait' ? 'friday' : 'portrait';
  const suffix = quality.value === '720' ? '-720' : '';
  const poster = film === 'portrait' && french ? 'portrait-poster-fr' : film + '-poster';
  title.textContent = films[film][lang][0];
  title.lang = lang;
  languages.forEach(button => button.setAttribute('aria-pressed', String(button.lang === lang)));
  play.href = 'assets/video/' + film + '-' + lang + suffix + '.mp4';
  play.lang = lang;
  play.setAttribute('aria-label', french ? 'Voir ' + title.textContent + ' en français' : 'Play ' + title.textContent + ' in English');
  play.querySelector('img').src = 'assets/video/' + poster + '.webp';
  play.querySelector('.runtime').textContent = films[film].duration;
  document.querySelector('#play-label').textContent = french ? 'Voir le film' : 'Watch the film';
  transcript.href = films[film].transcript + '#' + lang;
  transcript.lang = lang;
  transcript.textContent = french ? 'Transcription' : 'Transcript';
  credit.hidden = film !== 'friday';
  credit.lang = lang;
  credit.textContent = french
    ? 'La narration utilise un clone de ma voix avec mon autorisation. Le film mêle photos d’archives animées, illustrations générées par IA et simulation.'
    : 'AI narration uses an authorised clone of my voice. The film includes animated archive photos, AI illustrations and a simulation.';
  other.href = '?film=' + next + '&lang=' + lang + '#film';
  other.lang = lang;
  other.querySelector('strong').textContent = films[next][lang][0];
  other.querySelector('.subject').textContent = films[next][lang][1];
  other.querySelector('.runtime').textContent = films[next].duration;
  for (const track of movie.querySelectorAll('track')) {
    const src = 'assets/video/' + film + '-' + track.srclang + '.vtt';
    if (track.getAttribute('src') !== src) track.src = src;
  }
}

function loadMovie(time, resume) {
  statusLine.textContent = '';
  movie.src = play.href;
  movie.lang = lang;
  movie.preload = 'metadata';
  movie.onloadedmetadata = () => {
    if (time > 0) movie.currentTime = time;
  };
  if (resume) {
    movie.play().catch(error => {
      if (error.name === 'NotAllowedError') statusLine.textContent = lang === 'fr'
        ? 'Appuyez sur Lecture pour continuer.' : 'Press play in the video controls to continue.';
    });
  }
}

movie.addEventListener('error', () => {
  statusLine.textContent = lang === 'fr'
    ? 'Lecture impossible. Essayez une autre résolution ou lisez la transcription.'
    : 'Playback unavailable. Try another resolution or read the transcript.';
});

function changeVersion() {
  updateLinks();
  if (!movie.hidden) loadMovie(movie.ended ? 0 : movie.currentTime, !movie.paused);
}

function rememberSelection() {
  const url = new URL(location.href);
  url.searchParams.set('film', film);
  url.searchParams.set('lang', lang);
  history.replaceState(null, '', url);
}

languages.forEach(button => button.addEventListener('click', () => {
  if (lang === button.lang) return;
  lang = button.lang;
  changeVersion();
  rememberSelection();
}));
quality.addEventListener('change', changeVersion);

function startFilm(event) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (event.currentTarget === other) {
    film = film === 'portrait' ? 'friday' : 'portrait';
    updateLinks();
    rememberSelection();
  }
  play.hidden = true;
  movie.hidden = false;
  loadMovie(0, true);
  movie.focus({ preventScroll: true });
  movie.scrollIntoView({ block: 'nearest' });
}

play.addEventListener('click', startFilm);
other.addEventListener('click', startFilm);
updateLinks();
document.querySelector('.options').hidden = false;
other.hidden = false;
