// Comparison slider functionality
export function initComparison() {
  const viewportTilt = window.matchMedia('(hover: none), (pointer: coarse), (pointer: none)');
  const stages = [...document.querySelectorAll('.poster-stage')];
  const comparisonSliders = document.querySelectorAll('.comparison-slider');
  
  if (comparisonSliders.length === 0) {
    console.warn('No comparison sliders found');
    return;
  }

  comparisonSliders.forEach(slider => {
    const container = slider.closest('.comparison-container');
    const wrapper = slider.closest('.comparison-wrapper');
    const leftSide = wrapper.querySelector('.comparison-left');
    const rightSide = wrapper.querySelector('.comparison-right');
    const posterStage = slider.closest('.poster-stage');
    let isDragging = false;
    let currentPosition = 50;

    const updateSlider = (percentage) => {
      currentPosition = Math.max(0, Math.min(100, percentage));
      slider.style.insetInlineStart = `${currentPosition}%`;
      leftSide.style.clipPath = `inset(0 ${100 - currentPosition}% 0 0)`;
      rightSide.style.clipPath = `inset(0 0 0 ${currentPosition}%)`;
    };

    const handleMove = (clientX) => {
      if (!isDragging) return;
      const rect = wrapper.getBoundingClientRect();
      const x = clientX - rect.left;
      const percentage = (x / rect.width) * 100;
      updateSlider(percentage);
    };

    const startDrag = (event) => {
      isDragging = true;
      slider.style.transition = 'none';
      leftSide.style.transition = 'none';
      rightSide.style.transition = 'none';
      document.body.style.cursor = 'ew-resize';
      document.body.style.userSelect = 'none';
      container.classList.add('is-dragging');

      const clientX = event.type.includes('mouse') ? event.clientX : event.touches[0].clientX;
      handleMove(clientX);
    };

    const stopDrag = () => {
      if (!isDragging) return;
      isDragging = false;
      slider.style.transition = '';
      leftSide.style.transition = '';
      rightSide.style.transition = '';
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      container.classList.remove('is-dragging');

      if (!viewportTilt.matches) {
        setTimeout(() => {
          if (!isDragging) {
            updateSlider(50);
          }
        }, 100);
      }
    };

    // Mouse events
    slider.addEventListener('mousedown', startDrag);
    document.addEventListener('mousemove', (e) => {
      if (isDragging) {
        e.preventDefault();
        handleMove(e.clientX);
      }
    });
    document.addEventListener('mouseup', stopDrag);

    // Touch events
    slider.addEventListener('touchstart', (e) => {
      e.preventDefault();
      e.stopPropagation();
      startDrag(e);
    }, { passive: false });

    document.addEventListener('touchmove', (e) => {
      if (isDragging) {
        e.preventDefault();
        handleMove(e.touches[0].clientX);
      }
    }, { passive: false });

    document.addEventListener('touchend', stopDrag);

    // Touch toggle
    if (posterStage && viewportTilt.matches) {
      posterStage.addEventListener('click', (e) => {
        if (e.target.closest('.comparison-slider')) {
          return;
        }

        const wasComparing = posterStage.classList.contains('is-comparing');

        stages.forEach(stage => {
          if (stage !== posterStage) {
            stage.classList.remove('is-comparing');
          }
        });

        posterStage.classList.toggle('is-comparing', !wasComparing);
      });
    }

    // Desktop hover behavior
    if (!viewportTilt.matches) {
      container.addEventListener('mouseleave', () => {
        if (!isDragging) {
          updateSlider(50);
        }
      });

      posterStage.addEventListener('mouseenter', () => {
        if (!isDragging) {
          posterStage.classList.add('is-comparing');
        }
      });

      posterStage.addEventListener('mouseleave', () => {
        if (!isDragging) {
          posterStage.classList.remove('is-comparing');
        }
      });

      document.addEventListener('mouseup', () => {
        if (isDragging) {
          setTimeout(() => {
            const isHoveringPoster = posterStage.matches(':hover');
            if (!isHoveringPoster) {
              posterStage.classList.remove('is-comparing');
            }
          }, 0);
        }
      });
    }

    // Keyboard accessibility
    slider.setAttribute('tabindex', '0');
    slider.setAttribute('role', 'slider');
    slider.setAttribute('aria-label', 'Comparison slider');
    slider.setAttribute('aria-valuemin', '0');
    slider.setAttribute('aria-valuemax', '100');
    slider.setAttribute('aria-valuenow', '50');

    slider.addEventListener('keydown', (e) => {
      let newPosition = currentPosition;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        e.preventDefault();
        newPosition = Math.max(0, currentPosition - 5);
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        e.preventDefault();
        newPosition = Math.min(100, currentPosition + 5);
      } else if (e.key === 'Home') {
        e.preventDefault();
        newPosition = 0;
      } else if (e.key === 'End') {
        e.preventDefault();
        newPosition = 100;
      }
      if (newPosition !== currentPosition) {
        updateSlider(newPosition);
        slider.setAttribute('aria-valuenow', Math.round(newPosition));
      }
    });
  });

  // Close comparison on outside click (touch devices)
  if (viewportTilt.matches) {
    document.addEventListener('click', (e) => {
      const clickedPoster = e.target.closest('.poster-stage');
      if (!clickedPoster) {
        stages.forEach(stage => {
          stage.classList.remove('is-comparing');
        });
      }
    });
  }
}
