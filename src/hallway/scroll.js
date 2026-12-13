// Lenis smooth scroll + ScrollTrigger integration
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function createScroll(onProgress) {
  const lenis = new Lenis({ 
    lerp: 0.1, 
    smoothWheel: true 
  });
  
  lenis.on('scroll', ScrollTrigger.update);

  const tick = (t) => lenis.raf(t * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  const st = ScrollTrigger.create({
    trigger: '#hallway-track', 
    start: 'top top', 
    end: 'bottom bottom',
    onUpdate: (self) => onProgress(self.progress),
    onRefresh: (self) => onProgress(self.progress),
  });

  return {
    lenis, 
    st,
    lock: () => lenis.stop(),
    unlock: () => lenis.start(),
    toProgress(p) {
      const y = st.start + (st.end - st.start) * p;
      lenis.scrollTo(y, { immediate: true, force: true });
    },
    destroy() { 
      gsap.ticker.remove(tick); 
      st.kill(); 
      lenis.destroy(); 
    },
  };
}
