/* Live NDS check - form, loading, error and result states.
   Talks to the serverless endpoint at the form's data-api (default /api/check). */
(function () {
  "use strict";

  var section = document.querySelector("[data-check]");
  if (!section) return;

  var form = section.querySelector(".check-form");
  var input = section.querySelector("#check-url");
  var button = section.querySelector(".check-submit");
  var errorEl = section.querySelector("#check-error");
  var resultEl = section.querySelector("#check-result");
  var endpoint = section.getAttribute("data-api") || "/api/check";
  var defaultButtonHtml = button.innerHTML;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function setError(message) {
    if (!message) {
      errorEl.hidden = true;
      errorEl.textContent = "";
      input.removeAttribute("aria-invalid");
      return;
    }
    errorEl.hidden = false;
    errorEl.textContent = message;
    input.setAttribute("aria-invalid", "true");
  }

  function normalizeUrl(raw) {
    var value = String(raw || "").trim();
    if (!value) return null;
    if (!/^https?:\/\//i.test(value)) value = "https://" + value;
    try {
      var url = new URL(value);
      if (!/^https?:$/.test(url.protocol)) return null;
      if (!url.hostname || url.hostname.indexOf(".") === -1) return null;
      return url.toString();
    } catch (error) {
      return null;
    }
  }

  function ragClass(status) {
    return status === "pass" ? "rag--pass" : status === "partial" ? "rag--warn" : "rag--fail";
  }

  function showLoading() {
    resultEl.hidden = false;
    resultEl.innerHTML =
      '<p class="check-loading"><span class="check-spinner" aria-hidden="true"></span>Fetching the page and reading its markup… this can take a few seconds.</p>';
  }

  function render(result) {
    var nds = result.nds || { layers: [], overall: "fail" };
    var overall = nds.overall;
    var tileClass = overall === "pass" ? "status-tile--pass" : overall === "partial" ? "status-tile--warn" : "status-tile--fail";
    var overallWord = overall === "pass" ? "NDS detected" : overall === "partial" ? "Partly adopted" : "No NDS found";
    var host = result.finalUrl || result.url;
    try {
      host = new URL(host).hostname;
    } catch (error) {}
    var when = new Date(result.checkedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

    var layers = (nds.layers || [])
      .map(function (layer) {
        var evidence = layer.evidence && layer.evidence.length
          ? '<div class="check-evidence">' +
            layer.evidence
              .map(function (item) {
                return '<span class="chip chip--outline mono">' + escapeHtml(item) + "</span>";
              })
              .join("") +
            "</div>"
          : "";
        return (
          '<li class="check-layer">' +
          '<div class="check-layer-head"><span class="check-layer-name">' + escapeHtml(layer.label) + "</span>" +
          '<span class="rag ' + ragClass(layer.status) + '">' + (layer.status === "pass" ? "Detected" : "Not found") + "</span></div>" +
          '<p class="check-layer-detail">' + escapeHtml(layer.detail) + "</p>" +
          evidence +
          "</li>"
        );
      })
      .join("");

    var facts = [
      result.facts.https ? "HTTPS" : "No HTTPS",
      result.facts.govNg ? ".gov.ng" : "Not .gov.ng",
      Math.max(1, Math.round(result.facts.htmlBytes / 1024)) + " KB of HTML",
    ]
      .map(function (fact) {
        return '<span class="chip chip--outline">' + escapeHtml(fact) + "</span>";
      })
      .join("");

    var notChecked = (result.notChecked || [])
      .map(function (item) {
        return "<li>" + escapeHtml(item) + "</li>";
      })
      .join("");

    resultEl.innerHTML =
      '<div class="check-card">' +
      '<div class="check-card-head">' +
      "<div><p class=\"check-host mono\">" + escapeHtml(host) + "</p>" +
      '<p class="small">Checked ' + escapeHtml(when) + " · methodology " + escapeHtml(result.methodology) + "</p></div>" +
      '<span class="status-tile ' + tileClass + '">' + overallWord + "</span>" +
      "</div>" +
      '<div class="check-facts">' + facts + "</div>" +
      '<ul class="check-layers">' + layers + "</ul>" +
      '<div class="check-card-foot">' +
      '<div><p class="small"><strong>Not measured by this check:</strong></p><ul class="check-not">' + notChecked + "</ul></div>" +
      '<a class="btn btn--ghost btn--sm" href="mailto:okanumegracious@gmail.com?subject=Full%20audit%20request">Request the full audit</a>' +
      "</div></div>";

    resultEl.hidden = false;
    resultEl.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    setError("");

    var url = normalizeUrl(input.value);
    if (!url) {
      setError("Enter a public web address like https://agency.gov.ng");
      input.focus();
      return;
    }

    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    button.textContent = "Checking…";
    showLoading();

    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: url }),
    })
      .then(function (response) {
        return response
          .json()
          .catch(function () {
            return null;
          })
          .then(function (data) {
            return { ok: response.ok, data: data };
          });
      })
      .then(function (outcome) {
        if (outcome.ok && outcome.data && outcome.data.nds) {
          render(outcome.data);
        } else {
          var message =
            outcome.data && outcome.data.error
              ? outcome.data.error.message
              : "The live check is not available on this host right now. Try again, or request a full audit.";
          setError(message);
          resultEl.hidden = true;
        }
      })
      .catch(function () {
        setError("The live check could not be reached. It may not be deployed on this host yet - request a full audit instead.");
        resultEl.hidden = true;
      })
      .then(function () {
        button.disabled = false;
        button.removeAttribute("aria-busy");
        button.innerHTML = defaultButtonHtml;
      });
  });
})();
