// The bug-report form, used by the landing page and by Settings → About. It shows the facts that go
// with the report before anything is sent. The only network call besides loading the app is here,
// and only when the person taps Send.
import { h } from "./dom.js";
import { buildReport, mailtoLink, REPORT_URL, MAX_DESCRIPTION, MAX_CONTACT } from "../src/report.js";
import { APP_VERSION, readBuild } from "./update.js";

const isInstalled = () => !!(globalThis.matchMedia?.("(display-mode: standalone)").matches || globalThis.navigator?.standalone);

/** i18n: the page's i18n object. screen: a short name for where the person is, e.g. "landing" or "settings". */
export function createReportForm({ i18n, screen }) {
  const t = (key, vars) => i18n.t(key, vars);
  const what = h("textarea", { rows: 5, maxlength: MAX_DESCRIPTION, id: "report-what", required: true, "aria-describedby": "report-count" });
  const contact = h("input", { type: "text", maxlength: MAX_CONTACT, id: "report-contact", autocomplete: "off", "aria-describedby": "report-contact-help" });
  const count = h("p", { class: "note report-count", id: "report-count" });
  const facts = h("dl", { class: "report-facts" });
  const exact = h("pre", { class: "report-exact", tabindex: "0" });
  const status = h("p", { class: "note report-status", role: "status" });
  const mail = h("a", { class: "btn-ghost", hidden: true });
  const sendButton = h("button", { class: "btn-ghost primary", type: "button" });
  let build = null;

  const current = () => buildReport({
    description: what.value, contact: contact.value,
    version: APP_VERSION, build, userAgent: navigator.userAgent, installed: isInstalled(),
    lang: i18n.lang, latin: i18n.latin, screen,
  });

  function refresh() {
    count.textContent = t("report.counter", { n: what.value.length, max: MAX_DESCRIPTION });
    const r = current();
    // the facts do not depend on the words, so show them from a sample report when the box is empty
    const shown = r.ok ? r : buildReport({ description: "-", contact: contact.value, version: APP_VERSION, build, userAgent: navigator.userAgent, installed: isInstalled(), lang: i18n.lang, latin: i18n.latin, screen });
    facts.replaceChildren(...shown.rows.flatMap(([key, value]) => [h("dt", null, t(key)), h("dd", null, value)]));
    exact.textContent = JSON.stringify(shown.payload, null, 2);
    return r;
  }

  async function send() {
    const r = refresh();
    mail.hidden = true;
    if (!r.ok) {
      status.textContent = r.error === "empty" ? t("report.empty") : r.error === "too_long" ? t("report.tooLong", { max: MAX_DESCRIPTION }) : t("report.contactTooLong", { max: MAX_CONTACT });
      (r.error === "contact_too_long" ? contact : what).focus();
      return;
    }
    sendButton.disabled = true;
    status.textContent = t("report.sending");
    try {
      const response = await fetch(REPORT_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(r.payload) });
      if (!response.ok) throw new Error(String(response.status));
      status.textContent = t("report.sent");
      what.value = "";
      refresh();
    } catch {
      status.textContent = t("report.failed");
      const link = mailtoLink(r.payload);
      if (link) { mail.href = link; mail.hidden = false; }
    }
    sendButton.disabled = false;
  }

  sendButton.addEventListener("click", send);
  what.addEventListener("input", refresh);
  contact.addEventListener("input", refresh);

  const node = h("form", { class: "report edit", novalidate: true, on: { submit: e => e.preventDefault() } },
    h("p", { class: "note", "data-i18n": "report.help" }),
    h("label", { for: "report-what", "data-i18n": "report.what" }), what, count,
    h("label", { for: "report-contact", "data-i18n": "report.contact" }), contact,
    h("p", { class: "note", id: "report-contact-help", "data-i18n": "report.contactHelp" }),
    h("h3", { class: "report-sub", "data-i18n": "report.sends" }), facts,
    h("p", { class: "note", "data-i18n": "report.sendsNote" }),
    h("details", { class: "report-exact-wrap" }, h("summary", { "data-i18n": "report.showExact" }), exact),
    h("div", { class: "btn-row" }, sendButton, mail),
    status);

  /** Fill the texts in the current language; call again after the language changes. */
  function apply() {
    i18n.apply(node);
    sendButton.textContent = t("report.send");
    mail.textContent = t("report.mail");
    status.textContent = "";
    refresh();
  }
  readBuild().then(value => { build = value; refresh(); });
  apply();
  return { node, apply };
}
