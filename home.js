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
const direct = document.querySelector('#open-film');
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

if (navigator.connection?.saveData || (!movie.dataset.originalBase && matchMedia('(max-width: 800px)').matches)) {
  quality.value = '720';
}

function videoSources() {
  const name = film + '-' + lang;
  const hd = { url: 'assets/video/' + name + '.mp4', resolution: '1080' };
  const mobile = { url: 'assets/video/' + name + '-720.mp4', resolution: '720' };
  const originals = movie.dataset.originalBase;
  const sources = quality.value === '720' ? [mobile, hd] : [hd, mobile];
  if (originals && quality.value === '1080') {
    sources.unshift({ url: originals + name + '.mp4', resolution: '1080' });
  }
  return sources;
}

function updateLinks() {
  const french = lang === 'fr';
  const next = film === 'portrait' ? 'friday' : 'portrait';
  const poster = film === 'portrait' && french ? 'portrait-poster-fr' : film + '-poster';
  title.textContent = films[film][lang][0];
  title.lang = lang;
  languages.forEach(button => button.setAttribute('aria-pressed', String(button.lang === lang)));
  play.href = videoSources()[0].url;
  direct.href = play.href;
  direct.lang = lang;
  direct.textContent = french ? 'Ouvrir la vidéo directement ↗' : 'Open video directly ↗';
  play.lang = lang;
  play.setAttribute('aria-label', french ? 'Voir ' + title.textContent + ' en français' : 'Play ' + title.textContent + ' in English');
  play.querySelector('img').src = 'assets/video/' + poster + '.webp';
  movie.poster = play.querySelector('img').src;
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
  const sources = videoSources();
  statusLine.lang = lang;
  statusLine.textContent = '';
  direct.hidden = true;
  movie.lang = lang;
  movie.preload = 'auto';

  function attempt() {
    const source = sources.shift();
    quality.value = source.resolution;
    direct.href = source.url;
    movie.onloadedmetadata = () => {
      if (time > 0) movie.currentTime = time;
    };
    movie.onerror = () => {
      if (!movie.error || movie.error.code === MediaError.MEDIA_ERR_ABORTED) return;
      direct.hidden = false;
      if (sources.length) {
        time = movie.currentTime || time;
        statusLine.textContent = lang === 'fr' ? 'Essai d’une autre version…' : 'Trying another version…';
        attempt();
        return;
      }
      movie.hidden = true;
      play.hidden = false;
      statusLine.textContent = lang === 'fr'
        ? 'Lecture impossible. Réessayez ou ouvrez la vidéo directement.'
        : 'Couldn’t play the film. Try again or open the video directly.';
    };
    movie.onplaying = () => {
      statusLine.textContent = '';
      direct.hidden = true;
    };
    movie.src = source.url;
    movie.load();
    if (resume) {
      movie.play().catch(error => {
        if (error.name !== 'NotAllowedError') return;
        direct.hidden = false;
        statusLine.textContent = lang === 'fr'
          ? 'Appuyez sur Lecture pour continuer.' : 'Press play in the video controls to continue.';
      });
    }
  }

  attempt();
}

function changeVersion() {
  updateLinks();
  if (movie.hidden) {
    statusLine.textContent = '';
    direct.hidden = true;
    return;
  }
  loadMovie(movie.ended ? 0 : movie.currentTime, !movie.paused);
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
