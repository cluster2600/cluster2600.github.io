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
const retry = document.querySelector('#retry-film');
const languages = document.querySelectorAll('#filmLanguage button');
const quality = document.querySelector('#filmQuality');
const transcript = document.querySelector('#transcript');
const statusLine = document.querySelector('#filmStatus');
const direct = document.querySelector('#open-film');
const posterLink = document.querySelector('#direct-poster');
const title = document.querySelector('#film-title');
const credit = document.querySelector('#film .credit');
const other = document.querySelector('#other-film');
const params = new URLSearchParams(location.search);
const films = {
  portrait: {
    en: ['The Other Side of the Screen', 'Career portrait'],
    fr: ['De l’autre côté de l’écran', 'Mon parcours'],
    duration: '1:38', transcript: 'portrait.html'
  },
  friday: {
    en: ['Friday at Noon', 'The 160 TB recovery'],
    fr: ['Vendredi midi', 'La restauration de 160 To'],
    duration: '1:05', transcript: 'film.html'
  }
};
let film = params.get('film') === 'friday' ? 'friday' : 'portrait';
let lang = (params.get('lang') || navigator.language).startsWith('fr') ? 'fr' : 'en';

// Keep playback under native controls, including the first tap.
const smallScreen = matchMedia('(max-width: 800px), (pointer: coarse)').matches;
quality.value = navigator.connection?.saveData || smallScreen ? '720' : '1080';

// Refresh only the portrait assets. The recovery film keeps its original URLs.
function localAsset(name) {
  return 'assets/video/' + name + (film === 'portrait' ? '?v=5' : '');
}

function videoSources() {
  const name = film + '-' + lang;
  const hd = { url: localAsset(name + '.mp4'), resolution: '1080' };
  const mobile = { url: localAsset(name + '-720.mp4'), resolution: '720' };
  const base = film === 'portrait' ? movie.dataset.portraitBase : movie.dataset.originalBase;
  const version = film === 'portrait' ? 'v5' : 'v1';
  const originals = base && new URL('/' + version + '/', base).href;
  const full = [hd];
  if (originals) full.unshift({ url: originals + name + '.mp4', resolution: '1080' });

  // Independent HLS segments avoid byte-range requests against one large MP4.
  const compact = [mobile];
  if (originals && movie.canPlayType('application/vnd.apple.mpegurl')) {
    const url = new URL('/hls/' + version + '/' + name + '/index.m3u8', originals).href;
    compact.unshift({ url, resolution: '720' });
  }
  return quality.value === '720' ? compact.concat(full) : full.concat(compact);
}

function updateLinks() {
  const french = lang === 'fr';
  const next = film === 'portrait' ? 'friday' : 'portrait';
  const poster = film === 'portrait' && french ? 'portrait-poster-fr' : film + '-poster';
  title.textContent = films[film][lang][0];
  title.lang = lang;
  languages.forEach(button => button.setAttribute('aria-pressed', String(button.lang === lang)));
  direct.href = localAsset(film + '-' + lang + '-720.mp4');
  retry.textContent = french ? 'Réessayer' : 'Retry';
  statusLine.lang = lang;
  direct.lang = lang;
  direct.textContent = french ? 'Ouvrir la vidéo directement ↗' : 'Open video directly ↗';
  movie.poster = localAsset(poster + '.webp');
  transcript.href = films[film].transcript + '#' + lang;
  transcript.lang = lang;
  transcript.textContent = french ? 'Transcription' : 'Transcript';
  credit.hidden = false;
  credit.lang = lang;
  credit.textContent = film === 'portrait'
    ? (french
      ? 'Portraits originaux fixes, images d’archives animées avec l’aide de l’IA et animation 3D du projet Twin-45. Fanfare de Carolco, puis Danse macabre de Camille Saint-Saëns.'
      : 'Original still portraits, AI-animated archive images and a 3D model of the Twin-45 design. Carolco fanfare followed by Danse macabre by Camille Saint-Saëns.')
    : french
    ? 'La narration utilise un clone de ma voix avec mon autorisation. Le film mêle photos d’archives animées, illustrations générées par IA et simulation.'
    : 'AI narration uses an authorised clone of my voice. The film includes animated archive photos, AI illustrations and a simulation.';
  other.href = '?film=' + next + '&lang=' + lang + '#film';
  other.lang = lang;
  other.querySelector('strong').textContent = films[next][lang][0];
  other.querySelector('.subject').textContent = films[next][lang][1];
  other.querySelector('.runtime').textContent = films[next].duration;
  for (const track of movie.querySelectorAll('track')) {
    const src = localAsset(film + '-' + track.srclang + '.vtt');
    if (track.getAttribute('src') !== src) track.src = src;
  }
}

let attemptId = 0;
let stallTimer;

function loadMovie(time, resume) {
  const requestedQuality = quality.value;
  const sources = videoSources();
  movie.hidden = false;
  posterLink.hidden = true;
  retry.hidden = true;
  statusLine.textContent = '';
  movie.lang = lang;

  function attempt() {
    const id = ++attemptId;
    clearTimeout(stallTimer);
    const source = sources.shift();

    function recover() {
      if (id !== attemptId) return;
      clearTimeout(stallTimer);
      if (sources.length) {
        time = movie.currentTime || time;
        statusLine.textContent = lang === 'fr' ? 'Essai d’une autre version…' : 'Trying another version…';
        attempt();
        return;
      }
      ++attemptId;
      quality.value = requestedQuality;
      movie.pause();
      movie.hidden = true;
      posterLink.href = direct.href;
      posterLink.lang = lang;
      posterLink.querySelector('img').src = movie.poster;
      posterLink.querySelector('span').textContent = lang === 'fr'
        ? 'Voir la vidéo directement ↗' : 'Play video directly ↗';
      posterLink.hidden = false;
      retry.hidden = false;
      statusLine.textContent = lang === 'fr'
        ? 'Touchez l’image pour ouvrir le film dans le lecteur de votre appareil.'
        : 'Tap the image to open the film in your device’s video player.';
    }

    // A blocked host can leave play() pending without firing a media error.
    function watchPlayback() {
      clearTimeout(stallTimer);
      const at = movie.currentTime;
      stallTimer = setTimeout(() => {
        if (id === attemptId && !movie.paused && movie.currentTime === at) recover();
      }, 8000);
    }

    movie.onloadedmetadata = () => {
      quality.value = source.resolution;
      if (time > 0) movie.currentTime = time;
      if (!resume) statusLine.textContent = '';
    };
    movie.onerror = () => {
      if (movie.error && movie.error.code !== MediaError.MEDIA_ERR_ABORTED) recover();
    };
    movie.onplay = () => {
      resume = true;
      watchPlayback();
    };
    movie.onwaiting = watchPlayback;
    movie.onpause = () => {
      if (movie.paused && !movie.error) {
        clearTimeout(stallTimer);
        resume = false;
      }
    };
    movie.onplaying = () => {
      clearTimeout(stallTimer);
      statusLine.textContent = '';
    };

    if (movie.getAttribute('src') !== source.url || movie.error) movie.src = source.url;
    if (!resume) {
      if (time > 0) movie.preload = 'metadata';
      return;
    }
    watchPlayback();
    movie.play().catch(error => {
      if (id !== attemptId || error.name === 'AbortError') return;
      if (error.name !== 'NotAllowedError') {
        recover();
        return;
      }
      clearTimeout(stallTimer);
      statusLine.textContent = lang === 'fr'
        ? 'Appuyez sur Lecture pour continuer.' : 'Press play in the video controls to continue.';
    });
  }

  attempt();
}

function changeVersion() {
  updateLinks();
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

other.addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  film = film === 'portrait' ? 'friday' : 'portrait';
  updateLinks();
  rememberSelection();
  loadMovie(0, true);
  movie.focus({ preventScroll: true });
  movie.scrollIntoView({ block: 'nearest' });
});

retry.addEventListener('click', () => loadMovie(0, true));
changeVersion();
document.querySelector('.options').hidden = false;
other.hidden = false;
