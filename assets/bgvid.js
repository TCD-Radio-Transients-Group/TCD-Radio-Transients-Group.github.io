// Background starfield: keep it looping. Some browsers drop the loop after a while
// (power saving, a stalled read, a tab switch), so restart it whenever it ends,
// pauses or stops advancing. Holds still for visitors who ask for reduced motion.
(() => {
  const v = document.querySelector('.bgvid video');
  if (!v) return;
  const rm = matchMedia('(prefers-reduced-motion: reduce)');
  v.muted = true; v.loop = true; v.playsInline = true;
  const play = () => { if (!rm.matches && !document.hidden) v.play().catch(() => {}); };
  const restart = () => { try { v.currentTime = 0; } catch (e) {} play(); };
  v.addEventListener('ended', restart);
  v.addEventListener('pause', () => { if (!rm.matches && !document.hidden) setTimeout(play, 250); });
  v.addEventListener('stalled', play);
  v.addEventListener('error', () => setTimeout(() => { v.load(); play(); }, 1000));
  document.addEventListener('visibilitychange', play);
  rm.addEventListener('change', () => (rm.matches ? v.pause() : play()));
  // watchdog: if playback stops advancing, start it again
  let last = -1;
  setInterval(() => {
    if (rm.matches || document.hidden) return;
    if (v.currentTime === last) (v.duration && v.currentTime >= v.duration - 0.1) ? restart() : play();
    last = v.currentTime;
  }, 2000);
  if (rm.matches) v.pause(); else play();
})();
