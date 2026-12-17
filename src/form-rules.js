// Copyright (c) Synqt (Pty) Ltd. Licensed under the Apache License, Version 2.0 (see LICENSE).

import {text} from './strings.js';
import {validatePaymentMethod} from '@synqt/core/internal';

export const isBlank = (value) => (value ?? '').trim() === '';

/** Every provider of `operators`, once each, whichever bank the payer picks. */
export function providers(operators) {
    const seen = new Set();
    return operators.flatMap((operator) => operator.externalProviders).filter((provider) => !seen.has(provider.code) && seen.add(provider.code));
}

/** The first choice of each question, which the sheet starts with. */
export const defaultChoices = (form) => form.oneOfs.map((question) => question.choices[0]);

/**
 * Whether the field at `path` is shown, checked and sent while `chosen` (one per question, in order) is picked. A
 * question with nothing chosen, as when `chosen` is empty, shows all its fields.
 */
export function shows(form, path, chosen) {
    return form.oneOfs.every((question, index) => index >= chosen.length || chosen[index].paths.includes(path) || !question.choices.some((choice) => choice.paths.includes(path)));
}

export const mustFill = (path, chosen) => chosen.some((choice) => choice.required.includes(path));

/** Payer-facing problems with `values`, as `{ attr, text }` by field path, found before anything is sent. */
export function problems(form, values, chosen = defaultChoices(form)) {
    return form.fields.filter((field) => shows(form, field.path, chosen)).map((field) => problem(field, values, mustFill(field.path, chosen))).filter(Boolean);
}

/**
 * Fields the sheet can leave out of view: those the page prefilled whose value is still in place and passes its
 * checks. Once the first and last name are filled in, the name's optional extras (title, middle name, suffix) are left
 * out too, so the whole name section goes. `values` are the form's current values.
 */
export function filledIn(form, values, prefill, chosen) {
    const filled = form.fields
        .filter((field) => !isBlank(values[field.path]) && values[field.path] === prefill[field.path] && !problem(field, values, mustFill(field.path, chosen)))
        .map((field) => field.path);
    const named = ['customerName.firstName', 'customerName.lastName'].every((path) => filled.includes(path));
    const extras = !named
        ? []
        : form.fields
            .filter((field) => field.path.startsWith('customerName.') && !filled.includes(field.path) && !field.required && isBlank(values[field.path]))
            .map((field) => field.path);
    return [...filled, ...extras];
}

/**
 * True when the payer has nothing left to give: the method has mandatory fields, every one shown for `chosen` is in
 * `filled`, and nothing fails its checks. Methods with only optional fields keep their form for the payer.
 */
export function readyToPay(form, values, filled, chosen) {
    const mandatory = form.fields.filter((field) => shows(form, field.path, chosen) && (field.required || mustFill(field.path, chosen)));
    return mandatory.length > 0 && mandatory.every((field) => filled.includes(field.path)) && problems(form, values, chosen).length === 0;
}

export const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const patterns = new Map();

/** A spec pattern, matched anywhere in the value as JSON Schema does; Unicode mode where it uses `\p`. */
export function regex(pattern) {
    if (!patterns.has(pattern)) patterns.set(pattern, new RegExp(pattern, pattern.includes('\\p') ? 'u' : ''));
    return patterns.get(pattern);
}

/**
 * The problem with one field, if any, as `{ attr, text }`. `mustFill` is for the required fields of the chosen choice,
 * which the spec itself marks optional.
 */
export function problem(field, values, mustFill = false) {
    const value = (values[field.path] ?? '').trim();
    const length = [...value].length;
    const malformed =
        value !== '' &&
        ((field.minLength != null && length < field.minLength) ||
            (field.maxLength != null && length > field.maxLength) ||
            (field.pattern != null && !regex(field.pattern).test(value)) ||
            (field.kind === 'email' && !EMAIL.test(value)));
    if (value === '' && (mustFill || field.required)) return {attr: field.path, text: text('synqt_sheet_required')};
    if (malformed) return {attr: field.path, text: text(field.invalid ?? 'synqt_sheet_check_field')};
    return undefined;
}

/**
 * The payment method object for `form` from `values` by path. Blank values are left out, so an optional section
 * nobody filled in is not sent. Throws `SynqtArgumentError` naming the path of a missing required value.
 */
export function buildPaymentMethod(form, values) {
    const method = {paymentMethodCode: form.code};
    for (const [path, value] of Object.entries(values)) {
        if (isBlank(value)) continue;
        const keys = path.split('.');
        const last = keys.pop();
        let at = method;
        for (const key of keys) at = at[key] ??= {};
        at[last] = value.trim();
    }
    validatePaymentMethod(method);
    return method;
}
