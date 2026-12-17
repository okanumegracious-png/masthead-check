/* Live NDS check - form states.
   Uses the serverless endpoint when one is configured and reachable
   (data-api), otherwise falls back to the GitHub Actions queue: a
   prefilled issue is audited by a workflow and the result is committed
   to the repo (see .github/workflows/audit-issue.yml). */
(function () {
  "use strict";

  var section = document.querySelector("[data-check]");
  if (!section) return;

  var form = section.querySelector(".check-form");
  var input = section.querySelector("#check-url");
  var button = section.querySelector(".check-submit");
  var errorEl = section.querySelector("#check-error");
  var resultEl = section.querySelector("#check-result");
  var endpoint = section.getAttribute("data-api") || "";
  var localEndpoint = section.getAttribute("data-api-local");
  var isLocal = location.hostname === "localhost" || location.hostname === "127.0.0.1";
  if (isLocal && localEndpoint) endpoint = localEndpoint;
  var repo = section.getAttribute("data-repo") || "";
  var defaultButtonHtml = button.innerHTML;
  var ui = window.MastheadCheck || {};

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

  function showLoading() {
    resultEl.hidden = false;
    resultEl.innerHTML =
      '<p class="check-loading"><span class="check-spinner" aria-hidden="true"></span>Fetching the page and reading its markup… this can take a few seconds.</p>';
  }

  function queue(url) {
    if (!repo) {
      ui.renderError(resultEl, "The live check is not available on this host, and no GitHub repository is configured for the queue.");
      return;
    }
    ui.renderQueued(resultEl, {
      url: url,
      slug: ui.slugFor(url),
      issueUrl: ui.issueUrl(repo, url),
    });
  }

  function finish() {
    button.disabled = false;
    button.removeAttribute("aria-busy");
    button.innerHTML = defaultButtonHtml;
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

    if (!endpoint) {
      queue(url);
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
          ui.renderResult(resultEl, outcome.data);
          return;
        }
        if (outcome.data && outcome.data.error) {
          ui.renderError(resultEl, outcome.data.error.message);
          return;
        }
        // The endpoint answered but not with our API (for example a static
        // host returning its 404 page): fall back to the GitHub queue.
        queue(url);
      })
      .catch(function () {
        // No endpoint on this host: queue the audit on GitHub instead.
        queue(url);
      })
      .then(finish);
  });
})();
