// Hero name scramble animation
export function initHeroIntro() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const lines = [document.getElementById('headlineLine1'), document.getElementById('headlineLine2')];
  
  if (!lines[0] || !lines[1]) {
    console.warn('Hero headline elements not found');
    return;
  }
  
  const names = ['Aaman', 'Butt'];
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  const watchMedia = (query, callback) => {
    if (query.addEventListener) query.addEventListener('change', callback);
    else query.addListener(callback);
  };

  const slots = lines.map((line, index) => {
    const letters = Array.from(names[index], (character, position) => {
      const slot = document.createElement('span');
      slot.className = position === 0 ? 'name-letter name-initial' : 'name-letter name-animated';
      slot.dataset.letter = character;
      const glyph = document.createElement('span');
      glyph.className = 'name-glyph';
      glyph.dataset.letter = character;
      glyph.textContent = character;
      slot.append(glyph);
      return slot;
    });
    line.replaceChildren(...letters);
    return letters.map(slot => slot.firstElementChild);
  });

  let introFrame = 0;

  const restoreName = () => slots.forEach(letters => letters.forEach(slot => {
    slot.textContent = slot.dataset.letter;
  }));

  const stopIntro = () => { 
    cancelAnimationFrame(introFrame); 
    restoreName(); 
  };

  const playIntro = () => {
    stopIntro();
    if (reducedMotion.matches || document.hidden) return;
    
    let started;
    let previousTick = -1;
    const duration = 1100;

    const animate = timestamp => {
      if (started === undefined) started = timestamp;
      const elapsed = timestamp - started;
      if (elapsed >= duration || reducedMotion.matches || document.hidden) { 
        restoreName(); 
        return; 
      }

      const tick = Math.floor(elapsed / 60);
      if (tick !== previousTick) {
        slots.forEach((letters, lineIndex) => {
          letters.forEach((slot, position) => {
            if (position === 0) return;
            const revealAt = 320 + (position / (letters.length - 1)) * 680;
            if (elapsed >= revealAt) {
              slot.textContent = slot.dataset.letter;
            } else {
              let glyph = characters[(tick * 7 + position * 5 + lineIndex * 11) % characters.length];
              if (glyph === slot.dataset.letter.toUpperCase()) {
                glyph = characters[(characters.indexOf(glyph) + 1) % characters.length];
              }
              slot.textContent = glyph;
            }
          });
        });
        previousTick = tick;
      }
      introFrame = requestAnimationFrame(animate);
    };
    introFrame = requestAnimationFrame(animate);
  };

  const introReady = document.fonts
    ? Promise.race([document.fonts.ready, new Promise(resolve => setTimeout(resolve, 1200))])
    : Promise.resolve();

  introReady.then(playIntro);
  document.addEventListener('visibilitychange', () => document.hidden ? stopIntro() : playIntro());
  window.addEventListener('pageshow', event => { if (event.persisted) playIntro(); });
  watchMedia(reducedMotion, () => reducedMotion.matches ? stopIntro() : playIntro());
}
