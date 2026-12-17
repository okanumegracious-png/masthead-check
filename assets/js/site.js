/* Masthead Check - small progressive enhancements */
(function () {
  "use strict";

  // Print buttons: <button data-print> prints the current page (scorecard -> PDF)
  document.querySelectorAll("[data-print]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      window.print();
    });
  });

  // Mobile nav: <button data-nav-toggle aria-controls="mobile-menu">
  var toggle = document.querySelector("[data-nav-toggle]");
  var menu = toggle ? document.getElementById(toggle.getAttribute("aria-controls")) : null;
  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      var open = menu.getAttribute("data-open") === "true";
      menu.setAttribute("data-open", open ? "false" : "true");
      toggle.setAttribute("aria-expanded", open ? "false" : "true");
    });
  }

  // Copy buttons: <button data-copy="target-id">
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var target = document.getElementById(btn.getAttribute("data-copy"));
      if (!target) return;
      var text = target.innerText;
      var done = function () {
        var old = btn.textContent;
        btn.textContent = "Copied";
        setTimeout(function () {
          btn.textContent = old;
        }, 1400);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done);
      } else {
        var ta = document.createElement("textarea");
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand("copy");
          done();
        } finally {
          document.body.removeChild(ta);
        }
      }
    });
  });
})();


/* Scroll reveal: CSS owns the animation; IntersectionObserver triggers it.
   Unsupported browsers and reduced-motion users see all content immediately. */
(function () {
  "use strict";

  if (
    !("IntersectionObserver" in window) ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return;
  }

  var selectors = [
    "main > .page-head",
    "main > .section",
    "main > .wall-section",
    "main > .wall",
    "main > section",
    ".report-section",
    ".dash-section"
  ].join(",");

  var items = document.querySelectorAll(selectors);
  if (!items.length) return;

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-revealed");
      observer.unobserve(entry.target);
    });
  }, {
    threshold: 0.08,
    rootMargin: "0px 0px -6% 0px"
  });

  items.forEach(function (item) {
    item.classList.add("reveal-item");
    observer.observe(item);
  });
})();
