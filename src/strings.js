// Copyright (c) Synqt (Pty) Ltd. Licensed under the Apache License, Version 2.0 (see LICENSE).

import {failureMessages, formStringsEn, sheetStringsEn} from './generated.js';

/**
 * Payer-facing text by language. To add one, copy both English files to `<language>` versions, translate them and
 * list them here, such as `af: { ...formStringsAf, ...sheetStringsAf }`.
 */
export const translations = {
    en: {...formStringsEn, ...sheetStringsEn},
};

/**
 * Payer-facing text in the browser's language, falling back to English, then to the key itself. `%1$s` and `%1$d`
 * placeholders take `args` in order.
 * @param {string} key
 * @param {...(string|number)} args
 */
export function text(key, ...args) {
    const language = (globalThis.navigator?.language ?? 'en').split('-')[0];
    const template = translations[language]?.[key] ?? translations.en[key] ?? key;
    return template.replace(/%(\d+)\$[sd]/g, (_, position) => String(args[Number(position) - 1]));
}

/** Whether `key` has English text, so tests can catch a typo before a payer sees a raw key. */
export const hasText = (key) => key in translations.en;

/** Payer-facing wording (a string key) for a SYNQT failure code, whose own description is meant for the merchant. */
export const payerMessageKey = (code) => (Object.hasOwn(failureMessages, code) ? failureMessages[code] : undefined);
