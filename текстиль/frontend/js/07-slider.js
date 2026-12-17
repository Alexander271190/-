let sliderIndex = 0, sliderTimer = null;
const getActiveSlides = () => (state.slides||[]).filter(s=>s.active!==false && s.active!==0);

function renderSlider(){
  const wrap = $('#topSliderWrap'); if(!wrap) return;
  const slides = getActiveSlides(); const cfg = SL();
  const visible = V().slider !== false && slides.length > 0;
  if(!visible){ wrap.style.display='none'; stopSlider(); return; }
  wrap.style.display = ''; wrap.style.setProperty('--slider-height', Math.max(180, Math.min(650, Number(cfg.height)||320)) + 'px');
  if(sliderIndex >= slides.length) sliderIndex = 0;

  const effect = cfg.effect === 'slide' ? 'slide' : 'fade';
  const track = $('#sliderTrack');
  track.className = 'slider-track effect-' + effect;
  track.style.transform = '';
  track.innerHTML = slides.map((s, i) => {
    const bg = s.image ? `background-image:url('${esc(s.image)}')` : `background:${SLIDE_ARTS[s.art] || SLIDE_ARTS.cottonField}`;
    const caption = (s.title||s.caption) ? `<div class="slide-caption">${s.title?`<h3>${esc(s.title)}</h3>`:''}${s.caption?`<p>${esc(s.caption)}</p>`:''}</div>` : '';
    return `<a class="slide ${i===sliderIndex?'active':''}" href="${esc(s.link||'#catalog')}" data-i="${i}"><div class="slide-media" style="${bg}"></div>${caption}</a>`;
  }).join('');

  $('#sliderArrows').innerHTML = cfg.showArrows !== false && slides.length > 1
    ? `<button class="slider-arrow prev" onclick="sliderPrev(event)">‹</button><button class="slider-arrow next" onclick="sliderNext(event)">›</button>` : '';
  $('#sliderDots').innerHTML = cfg.showDots !== false && slides.length > 1
    ? slides.map((_, i) => `<button class="slider-dot ${i===sliderIndex?'active':''}" onclick="goToSlide(${i}, true)"></button>`).join('') : '';

  if(effect === 'slide') track.style.transform = `translateX(-${sliderIndex*100}%)`;
  startSlider();
}
function stopSlider(){ if(sliderTimer) clearInterval(sliderTimer); sliderTimer = null; }
function startSlider(){
  stopSlider(); const cfg = SL(); const count = getActiveSlides().length;
  if(cfg.autoplay === false || count < 2) return;
  const ms = Math.max(1500, Number(cfg.interval) || 4500);
  sliderTimer = setInterval(() => goToSlide(sliderIndex + 1), ms);
}
function goToSlide(idx, manual){
  const slides = getActiveSlides(); if(!slides.length) return;
  sliderIndex = (idx + slides.length) % slides.length;
  const effect = SL().effect === 'slide' ? 'slide' : 'fade';
  const track = $('#sliderTrack');
  if(effect === 'slide') track.style.transform = `translateX(-${sliderIndex*100}%)`;
  $$('.slide', track).forEach((el, i) => el.classList.toggle('active', i === sliderIndex));
  $$('#sliderDots .slider-dot').forEach((d, i) => d.classList.toggle('active', i === sliderIndex));
  if(manual) startSlider();
}
function sliderNext(e){ if(e){e.preventDefault();e.stopPropagation()} goToSlide(sliderIndex+1, true) }
function sliderPrev(e){ if(e){e.preventDefault();e.stopPropagation()} goToSlide(sliderIndex-1, true) }
