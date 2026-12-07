(() => {
  const root = document.querySelector('[data-sc-playlist]');
  if (!root) return;
  const frame = root.querySelector('iframe');
  const list = root.querySelector('ol');
  const status = root.querySelector('[role="status"]');
  // SoundCloud initially hydrates only the first few playlist items. Preserve
  // known titles by track ID instead of replacing later rows with undefined.
  const fallback = new Map([...list.querySelectorAll('button')].map(button => [button.dataset.scId, {
    title: button.querySelector('.sc-playlist-track-copy > span').textContent,
    url: button.dataset.scTrack,
    featured: button.dataset.scFeatured === 'true'
  }]));
  let widget, sounds = [], current = -1, paused = true, ready = false;
  function clock(milliseconds) {
    const seconds = Math.floor(milliseconds / 1000);
    return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  }
  function reflect() {
    list.querySelectorAll('button').forEach((button, index) => {
      button.setAttribute('aria-current', String(index === current));
      button.querySelector('.sc-playlist-number').textContent = index === current && !paused ? 'Ⅱ' : String(index + 1);
    });
  }
  function populate(results) {
    sounds = results;
    const items = results.map((sound, index) => {
      const known = fallback.get(String(sound.id));
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.scIndex = index;
      button.dataset.scId = sound.id;
      const number = document.createElement('span');
      number.className = 'sc-playlist-number';
      number.textContent = index + 1;
      const copy = document.createElement('span');
      copy.className = 'sc-playlist-track-copy';
      const title = document.createElement('span');
      title.textContent = known?.featured ? known.title : sound.title || known?.title || `Mix ${index + 1}`;
      copy.append(title);
      const duration = document.createElement('span');
      duration.className = 'sc-playlist-duration';
      duration.textContent = sound.duration ? clock(sound.duration) : '';
      button.append(number, copy, duration);
      item.append(button);
      return item;
    });
    list.replaceChildren(...items);
    reflect();
  }
  function sync() {
    widget.getCurrentSoundIndex(index => {
      current = index;
      widget.getCurrentSound(sound => {
        const button = list.querySelector(`[data-sc-index="${index}"]`);
        if (button && sound) {
          const known = fallback.get(String(sound.id));
          if (sound.title) button.querySelector('.sc-playlist-track-copy > span').textContent = known?.featured ? known.title : sound.title;
          if (sound.duration) button.querySelector('.sc-playlist-duration').textContent = clock(sound.duration);
        }
        reflect();
      });
    });
  }
  function initialize() {
    widget = window.SC.Widget(frame);
    widget.bind(SC.Widget.Events.READY, () => {
      widget.getSounds(results => {
        if (!results?.length) { status.textContent = 'This playlist is currently unavailable on SoundCloud.'; return; }
        populate(results);
        ready = true;
        status.textContent = '';
        sync();
      });
    });
    widget.bind(SC.Widget.Events.PLAY, () => {
      paused = false;
      document.querySelectorAll('audio').forEach(audio => audio.pause());
      status.textContent = '';
      sync();
    });
    widget.bind(SC.Widget.Events.PAUSE, () => { paused = true; sync(); });
    widget.bind(SC.Widget.Events.ERROR, () => { status.textContent = 'SoundCloud could not play this mix. Try another mix or open SoundCloud.'; });
  }
  list.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (!ready) { status.textContent = 'SoundCloud is still loading. Please try again in a moment.'; return; }
    const index = Number(button.dataset.scIndex);
    if (index === current) widget.toggle();
    else {
      current = index;
      paused = true;
      reflect();
      widget.skip(index);
      widget.play();
    }
  });
  if (window.SC?.Widget) initialize();
  else {
    const script = document.createElement('script');
    script.src = 'https://w.soundcloud.com/player/api.js';
    script.onload = initialize;
    script.onerror = () => { status.textContent = 'SoundCloud could not load. Use the SoundCloud link above.'; };
    document.head.append(script);
  }
  window.addEventListener('pagehide', () => widget?.pause());
})();
