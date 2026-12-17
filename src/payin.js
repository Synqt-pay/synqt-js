// The payment sheet and the Payment Web App, added to the core Payin and Synqt when this package is imported. The
// payer-facing names and wording come from here, so the core stays free of text.

import {methodForms} from './generated.js';
import {showPaymentApp} from './payment-app.js';
import {PaymentSheetModel, showPaymentSheet} from './sheet.js';
import {payerMessageKey, text} from './strings.js';
import {Payin, Synqt, SynqtAPIError, SynqtArgumentError} from '@synqt/core/internal';

/** The string key naming `code` for payers, or undefined if the sheet does not support it. */
const methodName = (code) => methodForms.find((methodForm) => methodForm.code === code)?.name;

const core = {
    availablePaymentOptions: Payin.prototype.availablePaymentOptions,
    status: Payin.prototype.status,
};

Object.assign(Payin.prototype, {
    /** As the core's, with each method's payer-facing `name` (undefined for methods the sheet does not support). */
    async availablePaymentOptions(options) {
        const methods = await core.availablePaymentOptions.call(this, options);
        return methods.map((method) => {
            const key = methodName(method.code);
            return {...method, name: key && text(key)};
        });
    },

    /** As the core's, with `failureReason.payerMessage` set to wording for payers. */
    async status() {
        const status = await core.status.call(this);
        const failure = status.failureReason;
        if (failure) failure.payerMessage = text(payerMessageKey(failure.code) ?? 'synqt_failure_general');
        return status;
    },


    /**
     * Collects the payer's details for `paymentMethodCode` (one of `Synqt.directPaymentMethods`) in a Synqt-branded
     * dialog, then creates the payin as `create` does. Errors, including SYNQT's field errors, stay in the dialog so the
     * payer can correct them. Resolves with the `create` result once the dialog has closed, or null if the payer closed
     * it without paying.
     *
     * The bank or provider field lists the banks `availablePaymentOptions` returns for this payin and method; an
     * optional one is hidden when SYNQT lists none. The summary names the merchant when the token also allows
     * `GET /merchant-info`. `prefill` is keyed by field path, such as `emailAddress` or `customerName.lastName`. CARD is
     * not offered: card details need PCI DSS compliant hosted fields.
     *
     * `onPresented` runs once the dialog is on screen, and `onPaymentStarted` each time a payment is sent to SYNQT (the
     * details passed the dialog's checks; SYNQT may still refuse them, and then there may be no payin). Aborting `signal`
     * closes the dialog and resolves with null, even if SYNQT already accepted the payment.
     *
     * Throws `SynqtArgumentError` only for a `paymentMethodCode` the sheet does not support.
     */
    async presentPaymentSheet({
                                  paymentMethodCode,
                                  prefill = {},
                                  customerIP,
                                  onPresented,
                                  onPaymentStarted,
                                  signal
                              }) {
        const form = methodForms.find((methodForm) => methodForm.code === paymentMethodCode);
        if (!form) throw new SynqtArgumentError(`Unknown paymentMethodCode ${paymentMethodCode}`);
        const {operators, merchant} = await this._sheetContext(form, signal);
        if (signal?.aborted) return null;
        const model = new PaymentSheetModel({
            form,
            prefill,
            operators,
            summary: {amount: String(this.money), merchant, method: text(form.name), reference: this.id},
            submit: (method) => this.create(method, {customerIP}),
        });
        if (onPaymentStarted) model.onPaymentStarted = onPaymentStarted;
        model.reloadOperators = (stop) => this._sheetOperators(form, stop);
        return showPaymentSheet(model, {onPresented, signal});
    },

    /**
     * Opens SYNQT's hosted Payment Web App in a popup window, and resolves once the payer reaches `returnURL` or closes
     * it: `{ type: 'returned', url }` with whatever the Payment Web App added to the URL, or `{ type: 'closed' }`. Either
     * way, ask `status()` where the payment stands. Call it straight from a click handler, or the browser blocks the
     * popup and this throws `SynqtArgumentError`. The return is seen only when `returnURL` is on this page's origin;
     * otherwise the popup stays open on it until the payer closes it.
     */
    presentPaymentApp({merchantCode, paymentMethodCode, prefill, extra, onPresented, signal}) {
        const url = this.paymentAppURL({merchantCode, paymentMethodCode, prefill, extra});
        return showPaymentApp(url, this.returnURL, {onPresented, signal});
    },

    /**
     * Sends this tab to the Payment Web App. The payer comes back through `returnURL`, so the page must pick up there.
     * To stay on this page instead, use `presentPaymentApp`.
     */
    openPaymentApp({merchantCode, paymentMethodCode, prefill, extra}) {
        window.location.assign(this.paymentAppURL({merchantCode, paymentMethodCode, prefill, extra}));
    },

    /**
     * Banks and providers for `form`'s bank or provider field (undefined if they could not be loaded), and the
     * merchant's name for the summary, which is a nicety: without it the summary leaves that row out.
     */
    async _sheetContext(form, signal) {
        const needsOperators = form.fields.some((field) => field.kind === 'paymentOperator' || field.kind === 'provider');
        const [operators, merchant] = await Promise.all([
            needsOperators ? this._sheetOperators(form, signal) : [],
            this._call('GET', '/merchant-info').then((body) => JSON.parse(body)?.channelInfo?.name || undefined, () => undefined),
        ]);
        return {operators, merchant: typeof merchant === 'string' ? merchant : undefined};
    },

    /**
     * SYNQT's banks and providers for `form`, empty if it lists none, or undefined if they could not be loaded. A
     * failed connection or a SYNQT server error is tried twice more, `retryAfter` ms apart; a refusal such as 403 is
     * not. `signal` stops the retries.
     */
    async _sheetOperators(form, signal, retryAfter = 2000) {
        for (let attempt = 0; attempt < 3; attempt++) {
            if (attempt > 0) await new Promise((resolve) => {
                const timer = setTimeout(resolve, retryAfter);
                signal?.addEventListener('abort', () => resolve(clearTimeout(timer)), {once: true});
            });
            if (signal?.aborted) return undefined;
            try {
                return (await this.availablePaymentOptions()).find((option) => option.code === form.code)?.operators ?? [];
            } catch (error) {
                if (error instanceof SynqtAPIError && error.httpCode < 500) return undefined;
            }
        }
        return undefined;
    },
});

/** Methods `payin.presentPaymentSheet` can collect details for, each `{ code, name }`. Offer only those
 * `payin.availablePaymentOptions()` also returns. */
Object.defineProperty(Synqt, 'directPaymentMethods', {
    get: () => methodForms.map((methodForm) => ({code: methodForm.code, name: text(methodForm.name)})),
    configurable: true,
});
