// Copyright (c) Synqt (Pty) Ltd. Licensed under the Apache License, Version 2.0 (see LICENSE).

import {SynqtArgumentError} from '@synqt/core/internal';

/** True when `url` is the return URL, whatever query the Payment Web App added; a longer path is not. */
export function isReturn(url, returnURL) {
    const current = new URL(url);
    const expected = new URL(returnURL);
    return current.origin === expected.origin && current.pathname === expected.pathname;
}

/**
 * Opens `url` in a popup and resolves `{ type: 'returned', url }` when the payer reaches `returnURL`, or
 * `{ type: 'closed' }` when they close the popup or `signal` aborts. The popup's address can be read only once it is
 * on this page's origin, so the return is seen only for a `returnURL` there.
 */
export function showPaymentApp(url, returnURL, {onPresented, signal} = {}) {
    const popup = window.open(url, 'synqt-payment', 'popup,width=480,height=760');
    if (!popup) throw new SynqtArgumentError('The browser blocked the Payment Web App window. Call presentPaymentApp from a click handler.');
    // Pages in the popup (the Payment Web App and any bank page it reaches) must not be able to navigate this tab.
    // The SDK keeps its own handle, so polling for the return still works.
    popup.opener = null;
    return new Promise((resolve) => {
        const finish = (result) => {
            clearInterval(timer);
            if (!popup.closed) popup.close();
            resolve(result);
        };
        // shortcut: polls, as a cross-origin popup sends no events; 300 ms is quick enough to feel instant.
        const timer = setInterval(() => {
            if (popup.closed) return finish({type: 'closed'});
            let href;
            try {
                href = popup.location.href;
            } catch {
                return; // still on SYNQT's or a bank's page
            }
            if (href && href !== 'about:blank' && isReturn(href, returnURL)) finish({type: 'returned', url: href});
        }, 300);
        signal?.addEventListener('abort', () => finish({type: 'closed'}), {once: true});
        onPresented?.();
    });
}
