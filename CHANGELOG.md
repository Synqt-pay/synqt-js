# Changelog

## 0.3.1 (Unreleased)

First release of the payment sheet as `@synqt/ui`. Before this, the web SDK was one package, `@synqt/js`. It is now split: `@synqt/core` holds the Synqt API client and `@synqt/ui` holds the payment sheet, the Payment Web App and their fonts and icons. `@synqt/ui` requires `@synqt/core` and re-exports its API, so `Synqt`, `Payin` and `Money` work from one script tag as before.

- A Synqt-branded payment sheet that asks the payer for exactly the details their payment method needs, sends the payment and shows the next step (open the app, QR code, countdown, or how to pay offline).
- The hosted Payment Web App, opened in a popup.
- One script with no dependencies, `dist/synqt.min.js` with its source map (and a readable `dist/synqt.js`), bundled with esbuild from `src/`. It sets the global `SynqtSDK` and loads Instrument Sans from the `fonts` folder beside it.
- `Payin.status()` gives `failureReason.payerMessage`, and `availablePaymentOptions()` gives each method a payer-facing `name`.
- No card fields, so the SDK stays out of PCI DSS scope.
