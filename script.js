// Pier Nine Comedy page: shows the events, face values and resale caps from the
// club's published terms file, and a price check form. site.js and site-actions.js
// import App from this URL, so they share one page object.
import { ClubData } from "./js/club-data.js";

/**
 * The page object: reads state and checks prices with the same code the assistant uses.
 */
class ClubPage {
  constructor() {
    this.lastCheck = null;
  }

  /**
   * :return: A promise of the page state: events, prices, caps and the last check here.
   */
  async getState() {
    const state = await ClubData.state();
    return {
      ...state,
      page_facts: ClubPage.pageFacts(),
      last_check_on_this_page: this.lastCheck,
    };
  }

  /**
   * :param listing: The listing fields.
   * :return: A promise of the check result, also shown on the page.
   */
  async checkPrice(listing) {
    const result = await ClubData.checkPrice(listing);
    this.lastCheck = result;
    ClubPage.showCheck(result);
    return result;
  }

  /**
   * :return: Facts that only the page's HTML holds, such as contact links.
   */
  static pageFacts() {
    if (typeof document === "undefined") return {};
    const facts = {};
    for (const el of document.querySelectorAll("[data-fact]")) {
      facts[el.dataset.fact] = el.getAttribute("href") || el.textContent.trim();
    }
    return facts;
  }

  /**
   * Render the events table.
   */
  static async renderEvents() {
    const box = document.querySelector("#events-body");
    const select = document.querySelector("#check-event");
    if (!box) return;
    const state = await ClubData.state();
    box.replaceChildren();
    for (const ev of state.events) {
      const article = document.createElement("article");
      article.className = "event";
      const h3 = document.createElement("h3");
      h3.textContent = `${ev.title}`;
      const when = document.createElement("p");
      when.className = "when";
      when.textContent = `${ev.date}${ev.time ? " at " + ev.time : ""} · up to ${ev.per_buyer_limit} tickets per buyer`;
      const rule = document.createElement("p");
      rule.className = ev.tiers[0].cap_per_ticket === null ? "rule no-resale" : "rule";
      rule.textContent = `Resale: ${ev.resale}. ${ev.resale_note}`;
      const table = document.createElement("table");
      const head = document.createElement("thead");
      const headRow = document.createElement("tr");
      for (const label of ["Seat tier", "Face value", "Fees", "Price with fees", "Resale cap per ticket"]) {
        const th = document.createElement("th");
        th.scope = "col";
        th.textContent = label;
        headRow.append(th);
      }
      head.append(headRow);
      table.append(head);
      const tbody = document.createElement("tbody");
      for (const t of ev.tiers) {
        const tr = document.createElement("tr");
        for (const v of [t.name, ClubPage.money(t.face_value, state.currency), ClubPage.money(t.fees, state.currency), ClubPage.money(t.paid, state.currency), t.cap_per_ticket === null ? "No resale" : ClubPage.money(t.cap_per_ticket, state.currency)]) {
          const td = document.createElement("td");
          td.textContent = v;
          tr.append(td);
        }
        tbody.append(tr);
      }
      table.append(tbody);
      article.append(h3, when, rule, table);
      box.append(article);
      if (select) {
        const option = document.createElement("option");
        option.value = ev.id;
        option.textContent = `${ev.title}, ${ev.date}`;
        select.append(option);
      }
    }
    document.querySelector("#terms-updated").textContent = state.terms_updated;
    ClubPage.fillTiers();
  }

  /**
   * Fill the tier list for the chosen event in the check form.
   */
  static async fillTiers() {
    const eventId = document.querySelector("#check-event").value;
    const state = await ClubData.state();
    const ev = state.events.find((e) => e.id === eventId);
    const select = document.querySelector("#check-tier");
    select.replaceChildren();
    for (const t of ev ? ev.tiers : []) {
      const option = document.createElement("option");
      option.value = t.id;
      option.textContent = t.name;
      select.append(option);
    }
  }

  /**
   * Show a check result under the form.
   *
   * :param result: The check result.
   */
  static showCheck(result) {
    const out = typeof document === "undefined" ? null : document.querySelector("#check-result");
    if (!out) return;
    const labels = {
      within_cap: "Within the club's cap",
      over_cap: "Over the club's cap",
      resale_not_permitted: "Resale not allowed for this event",
      cannot_verify: "Cannot verify",
    };
    out.className = `check-result ${result.verdict}`;
    const lines = [labels[result.verdict], ...result.reasons, ...result.flags];
    if (result.readings) {
      for (const r of result.readings) {
        const over = r.over_cap_total > 0 ? `${r.over_cap_total.toFixed(2)} ${result.currency} over the cap in total` : "within the cap";
        lines.push(`${r.basis === "total" ? "If the price is for all tickets" : "Per ticket"}: ${r.per_ticket.toFixed(2)} ${result.currency}, ${r.ratio_to_price_paid}x the listed price with fees (${r.ratio_to_face_value}x face value), ${over}`);
      }
    }
    out.replaceChildren(...lines.map((line, i) => {
      const p = document.createElement(i === 0 ? "strong" : "p");
      p.textContent = line;
      return p;
    }));
  }

  /**
   * :param value: An amount.
   * :param currency: A currency code.
   * :return: The amount with two decimals and the code.
   */
  static money(value, currency) {
    return `${value.toFixed(2)} ${currency}`;
  }

  /**
   * Wire the page's own check form to the same operation the assistant calls.
   */
  start() {
    ClubPage.renderEvents().catch((error) => {
      document.querySelector("#events-body").textContent = "Could not load the events: " + error.message;
    });
    document.querySelector("#check-event").addEventListener("change", ClubPage.fillTiers);
    document.querySelector("#check-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const form = new FormData(event.target);
      this.checkPrice({
        event_id: form.get("event"),
        tier_id: form.get("tier"),
        quantity: Number(form.get("quantity")),
        price: Number(form.get("price")),
        price_basis: form.get("basis"),
      });
    });
  }
}

/**
 * The page's export: one page object.
 */
export class App {
  static page = new ClubPage();
}

if (typeof document !== "undefined") {
  App.page.start();
}
