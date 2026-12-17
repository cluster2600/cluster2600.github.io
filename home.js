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
  const sources = [hd];
  if (originals) sources.unshift({ url: originals + name + '.mp4', resolution: '1080' });
  if (quality.value === '720') sources.unshift(mobile);
  else sources.push(mobile);
  return sources;
}

function updateLinks() {
  const french = lang === 'fr';
  const next = film === 'portrait' ? 'friday' : 'portrait';
  const poster = film === 'portrait' && french ? 'portrait-poster-fr' : film + '-poster';
  title.textContent = films[film][lang][0];
  title.lang = lang;
  languages.forEach(button => button.setAttribute('aria-pressed', String(button.lang === lang)));
  direct.href = movie.dataset.originalBase + film + '-' + lang + '.mp4';
  statusLine.lang = lang;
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

let attemptId = 0;
let stallTimer;

function loadMovie(time, resume) {
  const sources = videoSources();
  statusLine.textContent = '';
  movie.lang = lang;

  function attempt() {
    const id = ++attemptId;
    clearTimeout(stallTimer);
    const source = sources.shift();
    quality.value = source.resolution;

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
      movie.removeAttribute('src');
      movie.load();
      play.hidden = false;
      statusLine.textContent = lang === 'fr'
        ? 'Lecture impossible. Réessayez ou ouvrez la vidéo directement.'
        : 'Couldn’t play the film. Try again or open the video directly.';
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
      if (time > 0) movie.currentTime = time;
    };
    movie.onerror = () => {
      if (movie.error && movie.error.code !== MediaError.MEDIA_ERR_ABORTED) recover();
    };
    movie.onwaiting = watchPlayback;
    movie.onpause = () => {
      if (movie.paused) clearTimeout(stallTimer);
    };
    movie.onplaying = () => {
      clearTimeout(stallTimer);
      statusLine.textContent = '';
    };

    if (movie.getAttribute('src') !== source.url || movie.error) movie.src = source.url;
    if (!resume) {
      movie.preload = 'metadata';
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
  if (!play.hidden) {
    movie.src = videoSources()[0].url;
    statusLine.textContent = '';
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
  if (event.currentTarget === other && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
  event.preventDefault();
  if (event.currentTarget === other) {
    film = film === 'portrait' ? 'friday' : 'portrait';
    updateLinks();
    rememberSelection();
  }
  play.hidden = true;
  movie.controls = true;
  loadMovie(0, true);
  movie.focus({ preventScroll: true });
  movie.scrollIntoView({ block: 'nearest' });
}

play.addEventListener('click', startFilm);
other.addEventListener('click', startFilm);
play.hidden = false;
movie.controls = false;
changeVersion();
document.querySelector('.options').hidden = false;
other.hidden = false;
