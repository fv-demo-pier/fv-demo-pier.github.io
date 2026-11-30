// Registers Pier Nine Comedy's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
// Both actions only read: the club's page has nothing a visitor can change.
import { App } from "./script.js";
import { ListingSchema } from "./js/listing-schema.js";

/**
 * Describes the club page's operations as actions the agents can call.
 */
class SiteActions {
  /**
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.checkPriceAction());
  }

  /**
   * :return: The read action for events, face values, fees and resale caps.
   */
  static readStateAction() {
    return {
      name: "get_club_state",
      description: "Read Pier Nine Comedy's events (ids, titles, dates, times, per-buyer limits), each event's resale rule, and each seat tier's face value, fees, what the buyer paid and the resale cap per ticket, all from the club's published terms file; also the page's contact facts and the last check made on this page. Call it before answering about any of these.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: SiteActions.readState,
    };
  }

  /**
   * :return: A promise of the page state.
   */
  static readState() {
    return App.page.getState();
  }

  /**
   * :return: The read action that checks one resale price against the club's terms.
   */
  static checkPriceAction() {
    return {
      name: "check_resale_price",
      description: "Check one resale listing's price against the club's published resale terms. The site's code decides; report its verdict, reasons, flags and numbers as they are, and its cannot_prove list. Give event_id and tier_id from website_get_club_state when you know them; otherwise the event title, the date and the tier name as the listing writes them. Set price_basis to unknown when the listing does not say whether the price is per ticket or for all tickets. Changes nothing except the result shown on this page.",
      effect: "read",
      inputSchema: ListingSchema.schema(),
      execute: SiteActions.checkPrice,
    };
  }

  /**
   * :param args: The validated listing fields.
   * :return: A promise of the check result.
   */
  static checkPrice(args) {
    return App.page.checkPrice(args);
  }
}

export const registerActions = SiteActions.registerActions;
