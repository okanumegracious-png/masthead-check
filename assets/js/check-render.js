/* Shared rendering for NDS check results: used by the live check panel and
   by the GitHub-queued result page. Exposes window.MastheadCheck. */
(function () {
  "use strict";

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function ragClass(status) {
    return status === "pass" ? "rag--pass" : status === "partial" ? "rag--warn" : "rag--fail";
  }

  // Deterministic result slug: the hostname, dashed. Shared rule with
  // scripts/audit-issue.js so the site and the workflow agree.
  function slugFor(raw) {
    try {
      return new URL(raw).hostname
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
    } catch (error) {
      return "invalid";
    }
  }

  function hostFor(raw) {
    try {
      return new URL(raw).hostname;
    } catch (error) {
      return String(raw || "");
    }
  }

  function issueUrl(repo, raw) {
    var url = raw;
    var title = "Audit request: " + hostFor(raw);
    var body =
      "Please audit this public page:\n\nURL: " + url + "\n\n---\nQueued from the Masthead Check website. The audit bot will run the NDS markup check and reply with the result link.";
    return "https://github.com/" + repo + "/issues/new?title=" + encodeURIComponent(title) + "&body=" + encodeURIComponent(body);
  }

  function renderResult(container, result, options) {
    var opts = options || {};
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
      result.facts ? (result.facts.https ? "HTTPS" : "No HTTPS") : null,
      result.facts ? (result.facts.govNg ? ".gov.ng" : "Not .gov.ng") : null,
      result.facts ? Math.max(1, Math.round(result.facts.htmlBytes / 1024)) + " KB of HTML" : null,
    ]
      .filter(Boolean)
      .map(function (fact) {
        return '<span class="chip chip--outline">' + escapeHtml(fact) + "</span>";
      })
      .join("");

    var notChecked = (result.notChecked || [])
      .map(function (item) {
        return "<li>" + escapeHtml(item) + "</li>";
      })
      .join("");

    container.innerHTML =
      '<div class="check-card">' +
      '<div class="check-card-head">' +
      '<div><p class="check-host mono">' + escapeHtml(host) + "</p>" +
      '<p class="small">Checked ' + escapeHtml(when) + " · methodology " + escapeHtml(result.methodology || "") + "</p></div>" +
      '<span class="status-tile ' + tileClass + '">' + overallWord + "</span>" +
      "</div>" +
      '<div class="check-facts">' + facts + "</div>" +
      '<ul class="check-layers">' + layers + "</ul>" +
      '<div class="check-card-foot">' +
      '<div><p class="small"><strong>Not measured by this check:</strong></p><ul class="check-not">' + notChecked + "</ul></div>" +
      '<a class="btn btn--ghost btn--sm" href="mailto:okanumegracious@gmail.com?subject=Full%20audit%20request">Request the full audit</a>' +
      "</div></div>";

    container.hidden = false;
    if (opts.scroll !== false && container.scrollIntoView) {
      container.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
    }
  }

  function renderError(container, message) {
    container.hidden = false;
    container.innerHTML =
      '<div class="callout callout--warn">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg>' +
      "<span>" + escapeHtml(message) + "</span></div>";
  }

  function renderQueued(container, opts) {
    container.hidden = false;
    container.innerHTML =
      '<div class="check-card">' +
      '<div class="check-card-head">' +
      '<div><p class="check-host mono">' + escapeHtml(hostFor(opts.url)) + "</p>" +
      '<p class="small">Queued for an audit on GitHub Actions</p></div>' +
      '<span class="status-tile status-tile--warn">Queued</span>' +
      "</div>" +
      '<div class="check-facts">' +
      '<span class="chip chip--outline">No server needed</span>' +
      '<span class="chip chip--outline">Usually a few minutes</span>' +
      "</div>" +
      '<div class="check-layers" style="padding:16px 20px">' +
      '<p class="check-layer-detail">Open the prefilled issue and press <strong>Submit new issue</strong>. The audit bot runs the same NDS check, commits the JSON result to the repository, and replies on the issue with your result link.</p>' +
      "</div>" +
      '<div class="check-card-foot">' +
      '<a class="btn btn--primary btn--sm" href="' + escapeHtml(opts.issueUrl) + '" target="_blank" rel="noopener">Open the audit request</a>' +
      '<a class="btn btn--ghost btn--sm" href="check.html?site=' + encodeURIComponent(opts.slug) + '">Result page</a>' +
      "</div></div>";
  }

  window.MastheadCheck = {
    escapeHtml: escapeHtml,
    slugFor: slugFor,
    hostFor: hostFor,
    issueUrl: issueUrl,
    renderResult: renderResult,
    renderError: renderError,
    renderQueued: renderQueued,
  };
})();
