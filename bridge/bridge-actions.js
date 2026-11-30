// The actions Pier Nine Comedy shares with other agent sites, through its action
// bridge. The bridge loads this in a hidden frame on the club's origin, which has no
// page, so it uses the club's data module, not the page script.
import { ClubData } from "../js/club-data.js";
import { ListingSchema } from "../js/listing-schema.js";

/**
 * Shares the club's three reads with every site. Both return only what the club's public
 * page and terms file already show, and neither depends on a visitor: face values, caps,
 * and the club's own price check on a listing the caller describes.
 */
class BridgeActions {
  /**
   * Every site on the web: the club wants any marketplace or fan's checker to read its
   * prices, and these reads show nothing that is not already public.
   */
  static EVERY_SITE = ["*"];

  /**
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
    actions.register(BridgeActions.checkPriceAction());
    actions.register(BridgeActions.resaleTermsAction());
  }

  /**
   * :return: The shared read of events, prices and caps.
   */
  static readStateAction() {
    return {
      name: "get_club_state",
      description: "Read Pier Nine Comedy's events (ids, titles, dates, times, per-buyer limits), each event's resale rule, and each seat tier's face value, fees, the price with fees and the resale cap per ticket, all from the club's published terms file. Changes nothing. Call it before answering about any of these.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: BridgeActions.readState,
    };
  }

  /**
   * :return: A promise of the club's events, prices and caps.
   */
  static readState() {
    return ClubData.state();
  }

  /**
   * :return: The read every Face Value organizer shares under one name: its events,
   *   prices and caps, so a marketplace can see which events are this organizer's.
   */
  static resaleTermsAction() {
    return {
      name: "get_resale_terms",
      description: "Read this organizer's published resale terms as a table: events (ids, titles, dates), seat tiers with face value, fees, price paid and resale cap per ticket, and each event's resale rule. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: BridgeActions.readState,
    };
  }

  /**
   * :return: The shared price check.
   */
  static checkPriceAction() {
    return {
      name: "check_resale_price",
      description: "Check one resale listing's price against the club's published resale terms. The club's code decides; report its verdict, reasons, flags and numbers as they are, and its cannot_prove list. Give event_id and tier_id from website_get_club_state when you know them; otherwise the event title, the date and the tier name as the listing writes them. Set price_basis to unknown when the listing does not say whether the price is per ticket or for all tickets. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: ListingSchema.schema(),
      execute: BridgeActions.checkPrice,
    };
  }

  /**
   * :param args: The validated listing fields.
   * :return: A promise of the check result.
   */
  static checkPrice(args) {
    return ClubData.checkPrice(args);
  }
}

export const registerActions = BridgeActions.registerActions;
