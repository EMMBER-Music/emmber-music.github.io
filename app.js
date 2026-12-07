const menu=document.getElementById('menu'),btn=document.getElementById('menuBtn');
function setMenu(open){menu.classList.toggle('open',open);btn.setAttribute('aria-expanded',String(open));document.body.classList.toggle('menu-open',open);document.querySelector('main').inert=open;document.querySelector('footer').inert=open;btn.innerHTML=open?'<span aria-hidden="true">✕</span>':'<span aria-hidden="true">☰</span>';btn.setAttribute('aria-label',open?'Close menu':'Open menu');if(open)menu.querySelector('a').focus();else btn.focus();}
btn?.addEventListener('click',()=>setMenu(!menu.classList.contains('open')));
document.addEventListener('keydown',event=>{if(!menu?.classList.contains('open'))return;if(event.key==='Escape'){setMenu(false);return;}if(event.key==='Tab'){const first=btn,last=[...menu.querySelectorAll('a')].at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}});
let current='ALL';const search=document.getElementById('search'),filterButtons=document.querySelectorAll('[data-filter]');function filter(){let q=(search?.value||'').toLowerCase().trim(),count=0;document.querySelectorAll('.release').forEach(el=>{let show=(current==='ALL'||el.dataset.type===current)&&el.dataset.search.replace(/[’‘]/g, "'").includes(q.replace(/[’‘]/g, "'"));el.hidden=!show;if(show)count++});let empty=document.getElementById('empty');if(empty)empty.hidden=count>0}filterButtons.forEach(b=>b.addEventListener('click',()=>{current=b.dataset.filter;filterButtons.forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b))});filter()}));search?.addEventListener('input',filter);
filterButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter==='ALL')));
// Duplicate one cycle on either side to let native scrolling cross the seam.
const releaseTrack = document.getElementById('homeReleaseTrack');
if (releaseTrack) {
  const previous = document.getElementById('releasePrev');
  const next = document.getElementById('releaseNext');
  const position = document.getElementById('releasePosition');
  const cards = [...releaseTrack.querySelectorAll('.home-release')];
  const count = cards.length;
  const repeat = count > 1;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function copyCycle() {
    return cards.map(card => {
      const copy = card.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      copy.querySelector('a').tabIndex = -1;
      return copy;
    });
  }

  if (repeat) {
    releaseTrack.prepend(...copyCycle());
    releaseTrack.append(...copyCycle());
  }

  let step = 0;
  let current = 0;
  let scrollTimer;

  function scrollToIndex(index, behavior = 'instant') {
    releaseTrack.scrollTo({left: index * step, behavior});
  }

  function settle() {
    if (!step) return;
    const index = Math.round(releaseTrack.scrollLeft / step);
    current = index % count;
    const label = (current + 1) + ' / ' + count;
    if (position.textContent !== label) position.textContent = label;
    if (repeat && (index < count || index >= 2 * count)) scrollToIndex(count + current);
  }

  function measure() {
    if (!count) return;
    step = cards[0].getBoundingClientRect().width + parseFloat(getComputedStyle(releaseTrack).columnGap);
    scrollToIndex(repeat ? count + current : current);
  }

  function move(direction) {
    if (!repeat) return;
    const index = Math.round(releaseTrack.scrollLeft / step);
    scrollToIndex(index + direction, reducedMotion.matches ? 'instant' : 'smooth');
  }

  previous.disabled = next.disabled = !repeat;
  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));

  releaseTrack.addEventListener('keydown', event => {
    if (event.target !== releaseTrack) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      move(event.key === 'ArrowRight' ? 1 : -1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const index = Math.round(releaseTrack.scrollLeft / step);
      releaseTrack.children[index]?.querySelector('a').click();
    }
  });

  if ('onscrollend' in releaseTrack) {
    releaseTrack.addEventListener('scrollend', settle);
  } else {
    releaseTrack.addEventListener('scroll', () => {
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(settle, 150);
    }, {passive: true});
  }
  window.addEventListener('resize', measure);
  measure();
}

// Bandsintown's official widget reads the supplied artist's published events.
// Keep the bundled coming-soon state usable offline or if the service is blocked.
const bitBlocks = [...document.querySelectorAll('.bandsintown-block')];
function loadLiveDates() {
  if (document.querySelector('script[data-live-dates]')) return;
  const script = document.createElement('script');
  script.src = 'https://widgetv3.bandsintown.com/main.min.js';
  script.dataset.liveDates='true';
  script.charset = 'utf-8';
  script.async = true;
  bitBlocks.forEach(block => {
    const live = block.querySelector('.bandsintown-live');
    // Render normally so the official widget can measure its available width.
    live.hidden = false;
    const observer = new MutationObserver(() => {
      if (live.querySelector('.bit-event')) {
        block.classList.add('has-events');
        block.closest('.shows-empty')?.classList.add('has-live-dates');
      }
    });
    observer.observe(live, {childList:true,subtree:true});
  });
  script.onerror = () => bitBlocks.forEach(block => { block.querySelector('.bandsintown-live').hidden = true; });
  document.head.appendChild(script);
}

// Load only a selected SoundCloud player; audio always comes from SoundCloud.
const mixSearch = document.getElementById('mixSearch');
const mixCards = [...document.querySelectorAll('.mix-card')];
const mixButtons = [...document.querySelectorAll('.mix-load')];
let activeMixButton = null;
function unloadMix() {
  if (!activeMixButton) return;
  const panel = activeMixButton.parentElement;
  panel.querySelector('iframe')?.remove();
  panel.querySelector('.mix-player-status').textContent = '';
  activeMixButton.hidden = false;
  activeMixButton = null;
}
mixButtons.forEach(button => button.addEventListener('click', () => {
  unloadMix();
  stopReleasePreviews();
  document.querySelectorAll('[data-audio-player] audio').forEach(audio => audio.pause());
  activeMixButton = button;
  const frame = document.createElement('iframe');
  frame.src = button.dataset.embed;
  frame.title = 'SoundCloud player: ' + button.dataset.title;
  frame.allow = 'autoplay';
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.addEventListener('load', () => {
    button.parentElement.querySelector('.mix-player-status').textContent = 'Press play in the SoundCloud player. If unavailable, use the SoundCloud link below.';
  });
  button.hidden = true;
  button.parentElement.querySelector('.mix-player-status').textContent = 'Loading SoundCloud player…';
  button.parentElement.prepend(frame);
}));
mixSearch?.addEventListener('input', () => {
  const query = mixSearch.value.toLowerCase().replace(/[’‘]/g, "'").trim();
  let count = 0;
  mixCards.forEach(card => {
    const show = card.dataset.search.replace(/[’‘]/g, "'").includes(query);
    if (!show && card.contains(activeMixButton)) unloadMix();
    card.hidden = !show;
    if (show) count++;
  });
  document.getElementById('mixEmpty').hidden = count > 0;
});

// Publication previews support mouse hover, keyboard focus, tap, and Escape.
const pressOutlets = [...document.querySelectorAll('.press-outlet')];
function closePress(outlet) {
  outlet.classList.remove('is-open');
  outlet.dataset.pinned = '';
  outlet.querySelector('.press-trigger').setAttribute('aria-expanded', 'false');
  outlet.querySelector('.press-popover').hidden = true;
}
function positionPress(outlet) {
  const panel = outlet.querySelector('.press-popover');
  if (window.innerWidth <= 700) { panel.style.maxHeight = ''; outlet.classList.remove('press-above'); return; }
  const rect = outlet.querySelector('.press-trigger').getBoundingClientRect();
  const below = window.innerHeight - rect.bottom - 26;
  const above = rect.top - 26;
  const useAbove = above > below && below < 320;
  outlet.classList.toggle('press-above', useAbove);
  panel.style.maxHeight = Math.max(140, Math.min(550, useAbove ? above : below)) + 'px';
}
function openPress(outlet) {

  pressOutlets.filter(item => item !== outlet).forEach(closePress);
  outlet.classList.add('is-open');
  outlet.querySelector('.press-trigger').setAttribute('aria-expanded', 'true');
  outlet.querySelector('.press-popover').hidden = false;
  positionPress(outlet);
}
pressOutlets.forEach(outlet => {
  let leaveTimer;
  const trigger = outlet.querySelector('.press-trigger');
  outlet.addEventListener('pointerenter', event => {
    clearTimeout(leaveTimer);
    if (event.pointerType === 'mouse') openPress(outlet);
  });
  outlet.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'mouse') return;
    leaveTimer = setTimeout(() => {
      if (!outlet.dataset.pinned && !outlet.contains(document.activeElement)) closePress(outlet);
    }, 220);
  });
  outlet.addEventListener('focusin', () => openPress(outlet));
  outlet.addEventListener('focusout', () => setTimeout(() => {
    if (!outlet.contains(document.activeElement)) closePress(outlet);
  }, 0));
  trigger.addEventListener('click', () => {
    if (outlet.dataset.pinned) closePress(outlet);
    else { openPress(outlet); outlet.dataset.pinned = 'true'; }
  });
  outlet.querySelector('.press-close').addEventListener('click', () => { trigger.focus(); closePress(outlet); });
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  pressOutlets.filter(item => item.classList.contains('is-open')).forEach(outlet => {
    outlet.querySelector('.press-trigger').focus(); closePress(outlet);
  });
});
document.addEventListener('pointerdown', event => {
  if (!event.target.closest('.press-outlet')) pressOutlets.forEach(closePress);
});

window.addEventListener('resize', () => pressOutlets.filter(item => item.classList.contains('is-open')).forEach(positionPress));
window.addEventListener('scroll', () => pressOutlets.filter(item => item.classList.contains('is-open')).forEach(positionPress), {passive:true});

if(bitBlocks.length){bitBlocks.forEach(block=>{const button=document.createElement('button');button.type='button';button.className='load-live-dates';button.textContent='Load live dates';button.addEventListener('click',()=>{button.remove();loadLiveDates();});block.prepend(button);});}
// Optional first-party action counts. No collector, consent or privacy permission => no transmission.
const privacyDialog=document.getElementById('privacy-dialog');
const endpoint=document.body.dataset.analyticsEndpoint||'';
let consent='denied';try{consent=localStorage.getItem('emmber.measurement')||'denied';}catch{}
const privacySignals=()=>navigator.doNotTrack==='1'||navigator.globalPrivacyControl===true;
function consentStatus(){const status=document.getElementById('measurement-status');status.textContent=!endpoint?'No measurement service is connected. Nothing is sent.':privacySignals()?'Your browser privacy signal keeps measurement off.':consent==='granted'?'Optional measurement is on. You can withdraw consent here.':'Optional measurement is off.';}
document.querySelector('[data-open-privacy]')?.addEventListener('click',()=>{consentStatus();privacyDialog.showModal();});document.querySelector('[data-close-privacy]')?.addEventListener('click',()=>privacyDialog.close());
document.querySelectorAll('[data-consent]').forEach(button=>button.addEventListener('click',()=>{consent=button.dataset.consent;try{localStorage.setItem('emmber.measurement',consent);}catch{}consentStatus();}));
function measure(name,destination=''){if(document.body.dataset.build!=='production'||!endpoint||consent!=='granted'||privacySignals())return;const payload=JSON.stringify({event:name,page:location.pathname,destination,time:Math.floor(Date.now()/1000)});navigator.sendBeacon?.(endpoint,new Blob([payload],{type:'application/json'}));}
document.addEventListener('click',event=>{const control=event.target.closest('a,button');if(!control)return;let name=control.dataset.track;if(control.matches('.mix-load'))name='player_load';if(control.matches('.preview-toggle'))name='preview_toggle';if(!name&&control.matches('a[download]'))name='epk_download_click';if(!name&&control.getAttribute('href')?.startsWith('mailto:'))name='booking_intent';if(!name)return;let destination='';try{const url=new URL(control.getAttribute('href')||'',location.href);destination=url.protocol==='mailto:'?'email':url.hostname;}catch{}measure(name,destination);});
// A real subscription/form provider may call these only after confirmed success.
window.EMMBERMeasurement={bookingInquiryConfirmed:()=>measure('booking_inquiry_confirmed'),subscriptionConfirmed:()=>measure('subscription_confirmed')};

// Cards keep real listening links when JavaScript is unavailable.
let releaseOpener=null;
function stopReleasePreviews(){document.querySelectorAll('.minimal-preview audio').forEach(audio=>audio.pause());}
document.querySelectorAll('a[data-release]').forEach(link=>link.addEventListener('click',event=>{if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;const dialog=document.getElementById(link.dataset.release);if(!dialog)return;event.preventDefault();releaseOpener=link;unloadMix();stopReleasePreviews();dialog.showModal();document.body.classList.add('release-open');dialog.querySelector('.release-close').focus();}));
document.querySelectorAll('.release-dialog:not(.mix-dialog)').forEach(dialog=>{dialog.querySelector('.release-close').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>{const audio=dialog.querySelector('audio'),player=dialog.querySelector('.minimal-preview');audio.dataset.request=String(Number(audio.dataset.request||0)+1);audio.pause();audio.removeAttribute('src');audio.load();const toggle=player.querySelector('.preview-toggle');toggle.disabled=!player.dataset.deezerId;toggle.setAttribute('aria-pressed','false');toggle.setAttribute('aria-label',toggle.getAttribute('aria-label').replace(/^Pause/,'Play'));toggle.querySelector('span').textContent='▶';player.querySelector('.preview-status').textContent=player.dataset.deezerId?'30-second preview':'Preview unavailable';document.body.classList.remove('release-open');releaseOpener?.focus({preventScroll:true});});dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();});});
// Deezer's public JSONP endpoint refreshes expiring preview URLs on demand.
let previewRequest=0;
function freshDeezerPreview(id){return new Promise((resolve,reject)=>{if(!/^\d+$/.test(id))return reject(Error('Invalid recording'));const callback='emmberPreview_'+(++previewRequest);const script=document.createElement('script');const cleanup=()=>{clearTimeout(timer);script.remove();delete window[callback];};const timer=setTimeout(()=>{cleanup();reject(Error('Preview timed out'));},12000);window[callback]=data=>{cleanup();try{const url=new URL(data.preview);if(String(data.id)!==id||url.protocol!=='https:'||!/(^|\.)dzcdn\.net$/.test(url.hostname))throw Error('No preview');resolve(url.href);}catch{reject(Error('Preview unavailable'));}};script.src='https://api.deezer.com/track/'+id+'?output=jsonp&callback='+callback;script.referrerPolicy='no-referrer';script.onerror=()=>{cleanup();reject(Error('Preview unavailable'));};document.head.appendChild(script);});}
document.querySelectorAll('.minimal-preview[data-deezer-id]').forEach(player=>{const audio=player.querySelector('audio'),button=player.querySelector('.preview-toggle'),status=player.querySelector('.preview-status');const originalLabel=button.getAttribute('aria-label');function reflect(){const playing=!audio.paused&&!audio.ended;button.setAttribute('aria-pressed',String(playing));button.setAttribute('aria-label',originalLabel.replace(/^Play/,playing?'Pause':'Play'));button.querySelector('span').textContent=playing?'Ⅱ':'▶';}audio.addEventListener('playing',()=>{reflect();status.textContent='30-second preview';});audio.addEventListener('pause',reflect);audio.addEventListener('ended',reflect);audio.addEventListener('error',()=>{if(!audio.getAttribute('src'))return;status.textContent='Preview unavailable. Use a listening link above.';audio.removeAttribute('src');reflect();});button.addEventListener('click',async()=>{if(!audio.paused){audio.pause();return;}unloadMix();stopReleasePreviews();document.querySelectorAll('[data-audio-player] audio').forEach(other=>other.pause());const token=String(Number(audio.dataset.request||0)+1);audio.dataset.request=token;button.disabled=true;try{if(!audio.getAttribute('src')){status.textContent='Loading preview…';const url=await freshDeezerPreview(player.dataset.deezerId);if(!player.closest('dialog').open||audio.dataset.request!==token)return;audio.src=url;}if(audio.ended)audio.currentTime=0;await audio.play();}catch{if(audio.dataset.request===token&&player.closest('dialog').open)status.textContent=audio.getAttribute('src')?'Ready — press play.':'Preview unavailable. Use a listening link above.';}finally{if(audio.dataset.request===token){button.disabled=false;reflect();}}});});
let mixOpener=null;
document.querySelectorAll('[data-mix-dialog]').forEach(link=>link.addEventListener('click',event=>{if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;const dialog=document.getElementById(link.dataset.mixDialog);if(!dialog)return;event.preventDefault();mixOpener=link;unloadMix();stopReleasePreviews();dialog.showModal();document.body.classList.add('release-open');dialog.querySelector('.release-close').focus();}));
document.querySelectorAll('.mix-dialog').forEach(dialog=>{dialog.querySelector('.release-close').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>{if(dialog.contains(activeMixButton))unloadMix();document.body.classList.remove('release-open');mixOpener?.focus();});dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();});});

document.querySelector('[data-newsletter]')?.addEventListener('submit',event=>{event.preventDefault();const input=event.currentTarget.elements.email;const status=event.currentTarget.querySelector('[role=status]');if(!input.checkValidity()){input.reportValidity();return;}status.textContent='The mailing list is coming soon. Your email has not been saved or sent.';});

(()=>{const clean=p=>p.replace(/index\.html$/,'');const here=clean(location.pathname);menu?.querySelectorAll('a').forEach(a=>{if(clean(new URL(a.href).pathname)===here)a.setAttribute('aria-current','page');});const onScroll=()=>document.body.classList.toggle('scrolled',window.scrollY>24);window.addEventListener('scroll',onScroll,{passive:true});onScroll();window.matchMedia('(min-width:900px)').addEventListener('change',e=>{if(e.matches&&menu?.classList.contains('open'))setMenu(false);});})();

document.querySelector('[data-copy-email]')?.addEventListener('click',async event=>{const status=document.getElementById('booking-copy-status');try{await navigator.clipboard.writeText(event.currentTarget.dataset.copyEmail);status.textContent='Address copied.';}catch{status.textContent='Copying is not available here. Select the address above instead.';}});

// Shared direct-audio player for the featured set and the mix playlist.
document.querySelectorAll('[data-audio-player]').forEach(player => {
  const audio = player.querySelector('audio');
  const play = player.querySelector('.emmber-play');
  const seek = player.querySelector('.emmber-seek');
  const status = player.querySelector('.emmber-player-status');
  const tracks = [...player.querySelectorAll('.emmber-track')];
  const title = player.querySelector('.emmber-player-title');
  const elapsed = player.querySelector('[data-elapsed]');
  const duration = player.querySelector('[data-duration]');
  let current = 0;
  let request = 0;

  function clock(seconds) {
    if (!Number.isFinite(seconds)) return '—';
    const minutes = Math.floor(seconds / 60);
    return minutes + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
  }

  function reflect() {
    const playing = !audio.paused && !audio.ended;
    play.textContent = playing ? 'Ⅱ' : '▶';
    play.setAttribute('aria-pressed', String(playing));
    play.setAttribute('aria-label', (playing ? 'Pause ' : 'Play ') + tracks[current].dataset.title);
    tracks.forEach((track, index) => {
      track.setAttribute('aria-current', String(index === current));
      track.querySelector('.emmber-track-state').textContent = index === current && playing ? 'Ⅱ' : '▶';
    });
  }

  async function start() {
    const token = ++request;
    unloadMix();
    stopReleasePreviews();
    document.querySelectorAll('[data-audio-player] audio').forEach(other => {
      if (other !== audio) other.pause();
    });
    status.textContent = 'Loading mix…';
    try {
      await audio.play();
      if (token === request) status.textContent = '';
    } catch {
      if (token === request) status.textContent = 'Playback could not start. Try Play again or open the SoundCloud link.';
    }
  }

  function select(index, autoplay = false) {
    request++;
    audio.pause();
    current = index;
    const track = tracks[index];
    audio.removeAttribute('src');
    if (track.dataset.audio) audio.src = track.dataset.audio;
    audio.load();
    title.textContent = track.dataset.title;
    player.querySelector('.emmber-player-credit').textContent = track.dataset.credit;
    player.querySelector('.emmber-source').href = track.dataset.url;
    elapsed.textContent = '0:00';
    duration.textContent = '—';
    seek.value = 0;
    seek.disabled = true;
    play.disabled = !track.dataset.audio;
    status.textContent = track.dataset.audio ? '' : 'Audio file to be added. You can hear this mix on SoundCloud.';
    reflect();
    if (autoplay && track.dataset.audio) start();
  }

  play.addEventListener('click', () => {
    if (audio.paused) start();
    else { request++; audio.pause(); }
  });
  tracks.forEach((track, index) => track.addEventListener('click', () => {
    if (index === current && track.dataset.audio) play.click();
    else select(index, true);
  }));
  audio.addEventListener('loadedmetadata', () => {
    duration.textContent = clock(audio.duration);
    seek.disabled = !Number.isFinite(audio.duration);
  });
  audio.addEventListener('timeupdate', () => {
    elapsed.textContent = clock(audio.currentTime);
    if (Number.isFinite(audio.duration) && audio.duration > 0) seek.value = audio.currentTime / audio.duration * 1000;
  });
  seek.addEventListener('input', () => {
    if (Number.isFinite(audio.duration)) audio.currentTime = Number(seek.value) / 1000 * audio.duration;
  });
  audio.addEventListener('play', reflect);
  audio.addEventListener('pause', reflect);
  audio.addEventListener('ended', () => {
    const next = tracks.findIndex((track, index) => index > current && track.dataset.audio);
    if (next >= 0) select(next, true);
    else reflect();
  });
  audio.addEventListener('error', () => {
    status.textContent = 'This recording is unavailable. Use the SoundCloud link below.';
    seek.disabled = true;
    reflect();
  });
  window.addEventListener('pagehide', () => { request++; audio.pause(); });
  select(0);
});
