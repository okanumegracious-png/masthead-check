(function () {
  "use strict";

  var counters = document.querySelectorAll("#overview-metrics .js-count-up[data-count]");
  if (!counters.length) return;

  var reducedMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function showFinalValues() {
    counters.forEach(function (counter) {
      var target = Number(counter.getAttribute("data-count"));
      if (!Number.isFinite(target)) return;
      counter.textContent = String(target);
      counter.setAttribute("aria-label", String(target));
    });
  }

  if (reducedMotion || !("IntersectionObserver" in window) || !("requestAnimationFrame" in window)) {
    showFinalValues();
    return;
  }

  function animateCounter(counter) {
    var target = Number(counter.getAttribute("data-count"));
    if (!Number.isFinite(target) || target < 0) return;

    var duration = 1000;
    var startTime = null;

    function frame(timestamp) {
      if (startTime === null) startTime = timestamp;
      var progress = Math.min((timestamp - startTime) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      counter.textContent = String(Math.round(target * eased));

      if (progress < 1) {
        window.requestAnimationFrame(frame);
      } else {
        counter.textContent = String(target);
        counter.setAttribute("aria-label", String(target));
      }
    }

    counter.textContent = "0";
    window.requestAnimationFrame(frame);
  }

  var observer = new IntersectionObserver(function (entries, currentObserver) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      animateCounter(entry.target);
      currentObserver.unobserve(entry.target);
    });
  }, { threshold: 0.35 });

  counters.forEach(function (counter) {
    observer.observe(counter);
  });
})();