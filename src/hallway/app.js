// Main 3D hallway application
import { gsap } from 'gsap';
import { createStage } from './stage.js';
import { buildHallway } from './hallway.js';
import { buildPosters } from './posters.js';
import { createRig, stopProgress } from './rig.js';
import { createScroll } from './scroll.js';
import { createInteraction } from './interaction.js';
import { createDrawer } from './drawer.js';
import { createHUD } from './hud.js';
import { PROJECTS } from '../data/projects.js';

export async function start({ quality = 'high', onFail } = {}) {
  const canvas = document.getElementById('hallway-canvas');
  const container = document.getElementById('canvas-container');
  const modal = document.getElementById('project-modal');
  if (!canvas || !container || !modal) {
    const error = new Error('Required hallway elements are missing.');
    console.error(error);
    onFail?.(error);
    return null;
  }

  let stage, scroll, interaction, drawer, animate, onResize, onVisibility;
  let stopped = false;
  let activePoster = null;

  try {
    stage = createStage(canvas, quality);
    const { renderer, scene, camera } = stage;
    buildHallway(scene, quality);
    const { posters, pickables } = buildPosters(scene, renderer, quality);
    const rig = createRig(camera);
    const hud = createHUD();
    scroll = createScroll((progress) => {
      rig.setProgress(progress);
      hud.update(progress);
    });

    drawer = createDrawer(modal, PROJECTS);
    drawer.onRequestClose = closeProject;
    drawer.onVariantChange = (variant) => {
      if (!activePoster) return;
      const url = variant === 'base' ? activePoster.project.images2d.base : activePoster.project.images2d.alt;
      activePoster.applyTexture(url);
      activePoster.variant = variant;
    };
    drawer.onNavigate = (direction) => {
      if (!activePoster) return;
      const current = posters.indexOf(activePoster);
      const next = (current + (direction === 'next' ? 1 : -1) + posters.length) % posters.length;
      openProject(posters[next]);
    };

    interaction = createInteraction({
      container, camera, pickables, rig,
      onOpen: openProject,
    });

    function openProject(poster) {
      if (!poster || rig.mode === 'tween' || stopped) return;
      activePoster = poster;
      if (rig.mode === 'scroll') {
        scroll.lock();
        interaction.clearHover();
      }
      rig.zoomTo(poster, {
        onArrive: () => {
          if (stopped) return;
          drawer.open(poster.project);
          if (window.innerWidth > 864) rig.setShift(Math.min(448, window.innerWidth) / 2);
          history.pushState({ project: poster.project.id }, '', `#${poster.project.id}`);
        },
      });
    }

    function closeProject() {
      if (!activePoster || stopped) return;
      const posterIndex = posters.indexOf(activePoster);
      drawer.close();
      rig.setShift(0, 0.4);
      rig.release({
        progress: stopProgress(posterIndex),
        onDone: () => {
          if (stopped) return;
          scroll.toProgress(stopProgress(posterIndex));
          scroll.unlock();
        },
      });
      activePoster = null;
      history.pushState({}, '', location.pathname + location.search);
    }

    const onPopState = () => {
      if (rig.mode === 'inspect') closeProject();
    };
    window.addEventListener('popstate', onPopState);

    const hash = location.hash.slice(1);
    const hashProject = PROJECTS.find((project) => project.id === hash);
    if (hashProject) {
      const poster = posters.find((item) => item.project.id === hash);
      const index = posters.indexOf(poster);
      rig.jumpTo(stopProgress(index));
      requestAnimationFrame(() => {
        scroll.toProgress(stopProgress(index));
        window.setTimeout(() => openProject(poster), 300);
      });
    }

    animate = (_time, deltaTime) => {
      if (stopped) return;
      rig.update(Math.min((deltaTime || 16.67) / 1000, 0.1));
      renderer.render(scene, camera);
    };
    gsap.ticker.add(animate);
    onResize = () => stage.resize();
    window.addEventListener('resize', onResize, { passive: true });
    onVisibility = () => document.hidden ? gsap.ticker.sleep() : gsap.ticker.wake();
    document.addEventListener('visibilitychange', onVisibility);
    stage.resize();
    renderer.render(scene, camera);

    function stop() {
      if (stopped) return;
      stopped = true;
      gsap.ticker.remove(animate);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('popstate', onPopState);
      document.removeEventListener('visibilitychange', onVisibility);
      interaction?.destroy();
      scroll?.destroy();
      drawer?.close();
      scene.traverse((object) => {
        object.geometry?.dispose();
        if (!object.material) return;
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => {
          Object.values(material).forEach((value) => { if (value?.isTexture) value.dispose(); });
          material.dispose();
        });
      });
      renderer.dispose();
      renderer.forceContextLoss();
    }

    console.info('3D hallway initialized successfully');
    return { stop };
  } catch (error) {
    console.error('3D hallway initialization failed:', error);
    stopped = true;
    interaction?.destroy();
    scroll?.destroy();
    if (stage?.renderer) {
      stage.renderer.dispose();
      stage.renderer.forceContextLoss();
    }
    onFail?.(error);
    return null;
  }
}