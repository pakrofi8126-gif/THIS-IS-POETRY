/**
 * Anthology Runtime Configuration
 * -------------------------------
 * Visitor pages never display email addresses, access keys, or admin settings.
 * Configure delivery in `admin.html` (or set a serverless `/api/comment` endpoint
 * so keys remain strictly in server environment variables).
 */
window.ANTHOLOGY_CONFIG = {
  siteTitle: "THIS IS POETRY — Literary Escape",
  authorName: "Privilege The Poet",
  // Delivery mode: "formsubmit" | "web3forms" | "serverless" | "mailto"
  deliveryProvider: "web3forms",
  ownerEmail: "",
  web3formsKey: "0ee74a42-73c9-4c99-ab44-cba86f42fe8a",
  serverlessEndpoint: "/api/comment",
  // SHA-256 hash of admin passcode (default passcode: "ink2026" — change inside Admin Studio)
  adminPasscodeHash: "51cfdd7801aca19cff282bc038a0c16f9646523527ce3e4db5fc5d5fe4025cb1",
  // Time-of-day theme schedule (24-hour local clock):
  // Daylight (06:00 - 17:59) -> Muted Parchment (Theme 1)
  // Night (18:00 - 05:59)    -> Midnight Clouds (Theme 2)
  dayStartHour: 6,
  nightStartHour: 18,
  // Minimum 10-minute interval between automatic mascot walk-ins
  mascotIntervalMs: 10 * 60 * 1000,
  mascotFirstVisitDelayMs: 6500
};
