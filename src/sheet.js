// Copyright (c) Synqt (Pty) Ltd. Licensed under the Apache License, Version 2.0 (see LICENSE).

import {buildPaymentMethod, filledIn, isBlank, problem, problems, providers, readyToPay, shows} from './form-rules.js';
import {addFonts, css, icon, logo, orbitLoader} from './look.js';
import {payerMessageKey, text} from './strings.js';
import {SynqtAPIError, SynqtArgumentError} from '@synqt/core/internal';

/**
 * The payment sheet's state and behaviour, apart from the DOM: Pay checks the values, builds the payment method and
 * hands it to `submit`; a processing state covers the form meanwhile, and every error comes back next to its field.
 * The view sets `onChange`, and how to open links, copy text, announce errors and close the sheet.
 */
export class PaymentSheetModel {
    /**
     * `operators` is undefined when SYNQT's list could not be loaded.
     * @param {{form: object, prefill: Record<string, string>, operators?: object[], summary: {amount: string, merchant?: string, method: string, reference: string}, submit: (method: object) => Promise<object>}} p
     */
    constructor({form, prefill, operators, summary, submit}) {
        this.form = form;
        this.summary = summary;
        this.methodName = text(form.name);
        /** SYNQT's list of banks and providers could not be loaded, so a mandatory bank or provider field can't be filled in. */
        this.banksFailed = operators === undefined;
        this.loadingBanks = false;
        operators ??= [];
        this._operators = operators;
        this._submit = submit;
        this._closed = new AbortController();
        /** The fields the payer could fill in: an optional bank with no list from SYNQT has nothing to choose, so it goes. */
        this.inputs = form.fields.filter((field) => !(field.kind === 'paymentOperator' && operators.length === 0 && !field.required));
        /** @type {Record<string, string>} */
        this.values = {};
        // A dropdown keeps a prefill only if it is one of its options; one that is not is flagged below.
        const offList = new Set();
        for (const field of this.inputs) {
            const value = prefill[field.path] ?? '';
            const choices = choicesFor(field, operators);
            if (choices && !choices.some((option) => option.value === value)) {
                this.values[field.path] = '';
                if (!isBlank(value)) offList.add(field.path);
            } else this.values[field.path] = value;
        }
        /** The choice picked for each question: the one the page prefilled, else the first. */
        this.chosen = form.oneOfs.map((question) => question.choices.find((choice) => !isBlank(prefill[choice.paths[0]])) ?? question.choices[0]);
        /** Error text by field path. */
        this.marks = {};
        this.banner = undefined;
        this.processing = false;
        this.next = undefined;
        this.appProblem = undefined;
        this.toast = undefined;
        /** The field (or 'banner') to scroll to and focus, with a counter so asking for the same one twice still moves there. */
        this.focusRequest = undefined;
        /** The payin result once SYNQT accepted it, returned however the payer closes the sheet afterwards. */
        this.accepted = undefined;
        // Fields are checked as the payer goes, but a field they have not typed in only shows "Required" after Pay.
        this._edited = new Set();
        this._invalid = new Set(); // showing a problem found here, rechecked on every change
        this._refused = new Set(); // showing SYNQT's error, kept until the payer edits that field
        this._focused = undefined;
        this._finished = false;
        this.filledIn = new Set(); // _clearOthers keeps it in step, so it exists first
        this.chosen.forEach((choice, questionIndex) => this._clearOthers(questionIndex, choice));
        /** Fields the page prefilled with a value that passes its checks: hidden, but still sent. Shown again if SYNQT refuses it. */
        this.filledIn = new Set(filledIn(form, this.effectiveValues(), prefill, this.chosen));
        // A prefilled value left in view failed its checks, so its error shows from the start.
        for (const field of this.inputs) {
            if (isBlank(prefill[field.path]) || !this.visible(field.path)) continue;
            if (!offList.has(field.path)) this._check(field.path);
            else {
                this.marks[field.path] = text('synqt_sheet_check_field'); // a field's own invalid text is about typing, not picking
                this._invalid.add(field.path);
            }
        }

        // Set by the view.
        this.onChange = () => {
        };
        this.onFinish = (_result) => {
        };
        this.onPaymentStarted = () => {
        };
        /** Opens a link in a new tab, or the app that claims it; false if the browser refused. */
        this.openLink = (_link) => false;
        this.copy = (_value) => {
        };
        /** Reads text out to screen reader users without moving their focus. */
        this.announce = (_message) => {
        };
        /** Loads the banks and providers again, as the sheet first did, until `signal` aborts; undefined if they still could not be loaded. */
        this.reloadOperators = async (_signal) => undefined;
    }

    /**
     * A mandatory bank or provider field shown as "couldn't load" with Try again, as the payer can't fill it in. An
     * optional one stays as it was without a list: a bank field is hidden, a provider field takes a typed code.
     */
    banksMissing(field) {
        return this.banksFailed && field.required && (field.kind === 'paymentOperator' || field.kind === 'provider');
    }

    /** Try again: loads the banks and providers once more, with the same retries; the fields come back on success. */
    async retryBanks() {
        if (!this.banksFailed || this.loadingBanks) return;
        this.loadingBanks = true;
        this.onChange();
        const loaded = await this.reloadOperators(this._closed.signal);
        this.loadingBanks = false;
        if (!loaded) {
            this.onChange();
            return this.announce(text('synqt_sheet_banks_failed'));
        }
        this._operators = loaded;
        this.banksFailed = false;
        for (const field of this.inputs) {
            if (field.kind !== 'paymentOperator' && field.kind !== 'provider') continue;
            delete this.marks[field.path];
            this._invalid.delete(field.path);
            this._refused.delete(field.path);
            // A provider typed before the list came is kept only if it is one of the listed ones.
            if (!this.options(field)?.some((option) => option.value === this.values[field.path])) this.values[field.path] = '';
        }
        this.onChange();
    }

    /** Everything mandatory came from the page, so pay straight away; any refusal brings the form back with the error. */
    start() {
        if (readyToPay(this.form, this.effectiveValues(), [...this.filledIn], this.chosen)) this.pay();
    }

    /** Values as they are checked and sent: fields of choices the payer did not pick read as blank. */
    effectiveValues() {
        return Object.fromEntries(this.inputs.map((field) => [field.path, shows(this.form, field.path, this.chosen) ? this.values[field.path] ?? '' : '']));
    }

    /** The choices for a dropdown field, with "Choose one" or "No preference" first, or undefined for a typed field. */
    options(field) {
        const choices = choicesFor(field, this._operators);
        if (!choices) return undefined;
        // A provider is only asked for when it is needed, so it never offers "No preference".
        const header = text(field.required || field.kind === 'provider' ? 'synqt_sheet_choose_one' : 'synqt_sheet_no_preference');
        return [{value: '', label: header}, ...choices];
    }

    /** The hint under a field. A bank or provider the payer types (SYNQT listed none) says what to type. */
    hint(field) {
        if (!this.options(field) && field.kind === 'paymentOperator') return text('synqt_sheet_hint_bank_code');
        if (!this.options(field) && field.kind === 'provider') return text('synqt_sheet_hint_provider_code');
        return field.hint ? text(field.hint) : '';
    }

    visible(path) {
        return shows(this.form, path, this.chosen) && !this.filledIn.has(path);
    }

    /** A question is hidden once the page filled in every field of the chosen answer. */
    questionVisible(questionIndex) {
        return !this.chosen[questionIndex].paths.filter((path) => this.inputs.some((field) => field.path === path)).every((path) => this.filledIn.has(path));
    }

    /** Everything filled in by the page: the whole details section goes, leaving the summary and Pay. */
    get allFilledIn() {
        return this.inputs.length > 0 && !this.inputs.some((field) => this.visible(field.path));
    }

    /** The line under "Your details", only when there is nothing to enter. */
    get intro() {
        return this.inputs.length === 0 ? text('synqt_sheet_intro_nothing_to_enter') : undefined;
    }

    /** The payer typed in a field. Input longer than the field's `maxLength` is cut off. */
    setValue(field, value) {
        const chars = [...value];
        this.values[field.path] = field.maxLength != null && chars.length > field.maxLength ? chars.slice(0, field.maxLength).join('') : value;
        this._edited.add(field.path);
        if (this._refused.delete(field.path)) delete this.marks[field.path];
        if (this._invalid.has(field.path)) this._check(field.path);
        this.onChange();
    }

    /** Focus moved; the field it left is checked if the payer typed in it. */
    focus(path, isFocused) {
        if (isFocused) {
            this._focused = path;
            return;
        }
        if (this._focused !== path) return;
        this._focused = undefined;
        if (this._edited.has(path) && !this._refused.has(path)) {
            const before = this.marks[path];
            this._check(path);
            this.onChange();
            const field = this.inputs.find((input) => input.path === path);
            if (this.marks[path] && this.marks[path] !== before) this.announce(text('synqt_sheet_field_error', text(field.label), this.marks[path]));
        }
    }

    _check(path) {
        const field = this.form.fields.find((candidate) => candidate.path === path);
        const message = problem(field, this.effectiveValues(), this.chosen.some((choice) => choice.required.includes(path)))?.text;
        if (message === undefined) {
            delete this.marks[path];
            this._invalid.delete(path);
        } else {
            this.marks[path] = message;
            this._invalid.add(path);
        }
    }

    /** Shows the picked choice's fields. The others are emptied, so a detail the payer switched away from is never sent. */
    choose(questionIndex, choice) {
        this.chosen = this.chosen.map((current, index) => (index === questionIndex ? choice : current));
        this._clearOthers(questionIndex, choice);
        this.onChange();
    }

    _clearOthers(questionIndex, choice) {
        for (const path of this.form.oneOfs[questionIndex].choices.flatMap((otherChoice) => otherChoice.paths)) {
            if (choice.paths.includes(path) || !(path in this.values)) continue;
            this.values[path] = '';
            delete this.marks[path];
            this._edited.delete(path);
            this._invalid.delete(path);
            this._refused.delete(path);
            this.filledIn.delete(path); // emptied, so the payer enters it if they come back to this choice
        }
    }

    pay() {
        if (this.processing) return;
        this.marks = {};
        this._invalid.clear();
        this._refused.clear();
        this.banner = undefined;
        const values = this.effectiveValues();
        const found = problems(this.form, values, this.chosen);
        if (found.length) return this._showErrors(found);
        let method;
        try {
            method = buildPaymentMethod(this.form, values);
        } catch (error) {
            if (!(error instanceof SynqtArgumentError)) throw error;
            return this._showErrors([{attr: error.path, text: text('synqt_sheet_required')}]);
        }
        // While the request runs the form, close button included, is covered so the sheet cannot be closed half way through.
        this.processing = true;
        this.onChange();
        this.announce(text('synqt_sheet_processing'));
        this.onPaymentStarted();
        return this._send(method);
    }

    async _send(method) {
        try {
            const result = await this._submit(method);
            const nextStep = result.type === 'instructions' ? result.nextStep : undefined;
            if (nextStep && (nextStep.appLink || nextStep.qrCodeImageURL || nextStep.payInto)) {
                this.accepted = result;
                this.next = nextStep;
            } else {
                this.finish(result);
            }
        } catch (error) {
            if (error instanceof SynqtAPIError) this._showErrors(payinErrors(error), true);
            // fetch rejects with a TypeError when SYNQT cannot be reached, and a TimeoutError after 30 seconds.
            else if (error instanceof TypeError || error?.name === 'TimeoutError') this._showErrors([{text: text('synqt_error_unreachable')}]);
            else this._showErrors([{text: text('synqt_failure_general')}]);
        } finally {
            this.processing = false;
            this.onChange();
        }
    }

    /** Completes the sheet once, however it is closed. */
    finish(result) {
        if (this._finished) return;
        this._finished = true;
        this._closed.abort(); // stops a Try again still retrying
        this.onFinish(result);
    }

    /** Close or Done: the accepted result if SYNQT took the payment, else null. */
    close() {
        this.finish(this.accepted ?? null);
    }

    /** Opens the method's app (or its web page, where no app claims the link). */
    openApp() {
        const link = this.next?.appLink;
        if (!link) return;
        if (!this.openLink(link)) {
            this.appProblem = text('synqt_next_no_app', this.methodName);
            this.onChange();
            this.announce(this.appProblem);
        }
    }

    copyValue(label, value) {
        this.copy(value);
        const message = text('synqt_next_copied', label);
        this.toast = message;
        this.onChange();
        setTimeout(() => {
            if (this.toast !== message) return;
            this.toast = undefined;
            this.onChange();
        }, 2000);
    }

    /**
     * Errors for a shown field go under it; the rest go in the banner above the Pay button, named by label, not JSON
     * path. The first field with an error is scrolled to and focused, and screen readers read every error out.
     */
    _showErrors(errors, fromSynqt = false) {
        const general = [];
        const spoken = [];
        let first;
        for (const error of errors) {
            const path = error.attr && this.form.fields.find((field) => error.attr === field.path || error.attr.endsWith('.' + field.path))?.path;
            const input = this.inputs.find((field) => field.path === path);
            if (path && input && shows(this.form, path, this.chosen)) {
                this.filledIn.delete(path); // a prefilled value was refused: let the payer correct it
                this.marks[path] = error.text;
                spoken.push(text('synqt_sheet_field_error', text(input.label), error.text));
                (fromSynqt ? this._refused : this._invalid).add(path);
                first ??= path;
            } else {
                const field = path && this.form.fields.find((candidate) => candidate.path === path);
                general.push(field ? text('synqt_sheet_field_error', text(field.label), error.text) : error.text);
            }
        }
        if (general.length) this.banner = general.join('\n');
        this.announce([...spoken, ...general].join('\n'));
        const target = first ?? (general.length ? 'banner' : undefined);
        if (target) this.focusRequest = {path: target, count: (this.focusRequest?.count ?? 0) + 1};
        this.onChange();
    }
}

export function choicesFor(field, operators) {
    switch (field.kind) {
        case 'choice':
            return field.options.map((option) => ({value: option.value, label: text(option.label)}));
        case 'paymentOperator':
            return operators.length ? operators.map((operator) => ({value: operator.code, label: operator.name})) : undefined;
        case 'provider': {
            // Typed when SYNQT lists no providers.
            const ps = providers(operators);
            return ps.length ? ps.map((provider) => ({value: provider.code, label: provider.name})) : undefined;
        }
        default:
            return undefined;
    }
}

/** Payer-facing messages, `{ attr, text }`, for a refused POST /payins. */
export function payinErrors(apiError) {
    const messages = apiError.errors.map((err) => {
        if (err.code === 'SYSTEM') return {attr: err.field, text: text('synqt_error_system')};
        if (err.code === 'PAYIN_ALREADY_STARTED') return {
            attr: err.field,
            text: text('synqt_error_already_started')
        };
        // SYNQT's description is written for the merchant (and may echo payer data), so it is never shown.
        const key = payerMessageKey(err.code) ?? (err.field ? 'synqt_sheet_check_field' : 'synqt_failure_general');
        return {attr: err.field, text: text('synqt_error_with_code', text(key), err.code)};
    });
    if (messages.length) return messages;
    if (apiError.httpCode === 401) return [{text: text('synqt_error_session_expired')}];
    if (apiError.httpCode === 403) return [{text: text('synqt_error_not_allowed')}];
    return [{text: text('synqt_error_http', apiError.httpCode)}];
}

/** Time from `now` to `iso` as "01:59:17", or "" once it has passed. Undefined if `iso` is unreadable. */
export function timeLeft(iso, now = Date.now()) {
    const at = Date.parse(iso);
    if (Number.isNaN(at)) return undefined;
    const secs = Math.floor((at - now) / 1000);
    const two = (number) => String(number).padStart(2, '0');
    return secs <= 0 ? '' : `${two(Math.floor(secs / 3600))}:${two(Math.floor((secs % 3600) / 60))}:${two(secs % 60)}`;
}

/** Builds an element. `on*` attributes become listeners; false and undefined attributes are left out. */
export function el(tag, attrs = {}, ...children) {
    const element = document.createElement(tag);
    for (const [name, value] of Object.entries(attrs)) {
        if (name === 'class') element.className = value;
        else if (name === 'html') element.innerHTML = value; // only ever the SDK's own icons
        else if (name.startsWith('on')) element.addEventListener(name.slice(2), value);
        else if (value !== undefined && value !== false) element.setAttribute(name, value === true ? '' : value);
    }
    element.append(...children.filter((child) => child != null && child !== false));
    return element;
}

// Links come from SYNQT's response; anything that would run in this page is never opened.
// Judged on the scheme the browser will use: its URL parser drops leading control characters and any tab or
// newline, which a check on the raw text misses ("\u0001javascript:", "java\tscript:"). Unparseable links are refused.
export const UNSAFE_SCHEMES = new Set(['javascript:', 'data:', 'vbscript:', 'file:']);
export const isUnsafeLink = (link) => {
    try {
        return UNSAFE_SCHEMES.has(new URL(link).protocol);
    } catch {
        return true;
    }
};
export const QR_IMAGE = /^(https:|data:image\/)/i;

/** The value, unless it is blank or the "-" SYNQT sends for a detail it does not have. */
export const shown = (value) => (typeof value !== 'string' || value.trim() === '' || value === '-' ? undefined : value);

export const AUTOCOMPLETE = {
    emailAddress: 'email',
    phoneNumber: 'tel',
    'customerName.titleBefore': 'honorific-prefix',
    'customerName.firstName': 'given-name',
    'customerName.middleName': 'additional-name',
    'customerName.lastName': 'family-name',
    'customerName.titleAfter': 'honorific-suffix',
    'account.accountName': 'name',
    'paymentLocation.postalCode': 'postal-code',
    'paymentLocation.city': 'address-level2',
};

/**
 * Shows `model` as a modal dialog (a bottom sheet on narrow screens, a centred card on wider ones) and resolves with
 * its result once, however it closes. Only the close button, Done or Escape close it, never a click outside, and none
 * of them while a payment is being sent. It sits in a shadow root, so the page's styles do not reach it.
 */
export function showPaymentSheet(model, {onPresented, signal} = {}) {
    addFonts();
    const host = el('div', {'data-synqt-sheet': ''});
    const root = host.attachShadow({mode: 'closed'});
    const coarse = matchMedia('(pointer: coarse)').matches;
    const timers = [];
    let stopLoader;
    let nextBuilt = false;
    let focusCount = 0;

    const live = el('div', {class: 'sr', 'aria-live': 'assertive'});
    const toast = el('div', {class: 'toast', role: 'status'});
    const close = el('button', {
        type: 'button',
        class: 'icon-button',
        'aria-label': text('synqt_sheet_close'),
        html: icon('close'),
        onclick: () => model.close()
    });
    const header = el('header', {}, el('span', {html: logo(text('synqt_sheet_logo'))}), close);
    const formView = el('div');
    const nextView = el('div', {hidden: true});
    const body = el('div', {class: 'body'}, formView, nextView);
    const footer = el('footer');
    const loader = el('canvas');
    const processing = el('div', {class: 'processing', hidden: true},
        loader,
        el('h2', {}, text('synqt_sheet_processing')),
        el('p', {class: 'muted'}, text('synqt_sheet_processing_detail')));
    const dialog = el('dialog', {'aria-label': text('synqt_sheet_pay', model.summary.amount)}, header, body, el('div', {class: 'toast-anchor'}, toast), footer, processing, live);
    root.append(el('style', {}, css), dialog);

    // The form, built once; update() shows, hides and fills its parts.
    const fields = new Map();
    /** Mandatory bank or provider fields whose list didn't load, by path, each shown as its label, why, and Try again. */
    const missing = new Map();
    let ids = 0;
    const headings = [];
    const questions = [];
    const details = model.intro
        ? [el('h2', {class: 'title'}, text('synqt_sheet_your_details')), el('p', {class: 'muted intro'}, model.intro)]
        : [el('h2', {class: 'title no-intro'}, text('synqt_sheet_your_details'))];
    const banner = el('div', {class: 'banner', tabindex: '-1', hidden: true});
    const errorBanner = (message) => el('div', {class: 'banner'}, el('span', {html: icon('warning')}).firstChild, el('span', {}, message));
    formView.append(summaryCard(model.summary.amount, true, true), ...details);

    const field = (formField) => {
        const id = `f${ids++}`;
        if (model.banksMissing(formField)) return banksFailed(formField, id);
        const options = model.options(formField);
        const help = el('p', {class: 'help', id: id + 'h'});
        const common = {id, 'aria-describedby': id + 'h', required: formField.required};
        const input = options
            ? el('select', {
                ...common,
                onchange: () => model.setValue(formField, input.value)
            }, ...options.map((option) => el('option', {value: option.value}, option.label)))
            : el('input', {
                ...common,
                type: formField.kind === 'email' ? 'email' : formField.kind === 'phone' ? 'tel' : 'text',
                inputmode: formField.kind === 'number' ? 'numeric' : formField.kind === 'email' ? 'email' : formField.kind === 'phone' ? 'tel' : undefined,
                autocomplete: AUTOCOMPLETE[formField.path] ?? 'off',
                placeholder: formField.placeholder ? text(formField.placeholder) : undefined,
                autocapitalize: formField.path.endsWith('Name') ? 'words' : formField.kind === 'text' ? undefined : 'off',
                spellcheck: formField.kind === 'text' && formField.path.endsWith('Name') ? undefined : 'false',
                enterkeyhint: 'done',
                oninput: () => model.setValue(formField, input.value),
                // Enter closes the keyboard so the payer can review; it never pays.
                onkeydown: (event) => {
                    if (event.key !== 'Enter' || event.isComposing) return;
                    event.preventDefault();
                    input.blur();
                },
                onfocus: () => model.focus(formField.path, true),
                onblur: () => model.focus(formField.path, false),
            });
        const control = options ? el('div', {class: 'select'}, input, el('span', {html: icon('chevronDown')}).firstChild) : input;
        const wrap = el('div', {class: 'field'}, el('label', {for: id}, text(formField.label)), control, help);
        fields.set(formField.path, {formField, wrap, input, help});
        return wrap;
    };

    // The form in order: a question's tiles and all its fields go where the first of those fields would have been, and a
    // section heading goes before the first field of each section.
    let section;
    for (const formField of model.inputs) {
        const questionIndex = model.form.oneOfs.findIndex((question) => question.choices.some((choice) => choice.paths.includes(formField.path)));
        if (questionIndex >= 0) {
            const oneOf = model.form.oneOfs[questionIndex];
            const paths = oneOf.choices.flatMap((choice) => choice.paths);
            if (formField.path !== paths.find((path) => model.inputs.some((input) => input.path === path))) continue;
            const radios = oneOf.choices.map((choice) =>
                el('input', {type: 'radio', name: `q${questionIndex}`, onchange: () => model.choose(questionIndex, choice)}));
            const box = el('fieldset', {},
                el('legend', {class: 'section'}, text(oneOf.question)),
                el('div', {class: 'tiles'}, ...oneOf.choices.map((choice, index) => el('label', {class: 'tile'}, radios[index], text(choice.label)))),
                ...model.inputs.filter((input) => paths.includes(input.path)).map(field));
            questions.push({el: box, questionIndex, radios});
            formView.append(box);
            continue;
        }
        if (formField.section && formField.section !== section) {
            const heading = el('h3', {class: 'section'}, text(formField.section));
            headings.push({el: heading, section: formField.section});
            formView.append(heading);
        }
        section = formField.section;
        formView.append(field(formField));
    }
    formView.append(banner);

    function banksFailed(formField, id) {
        // Disabled with aria-disabled while loading, so focus stays on it; the text stays in it as its name.
        const retry = el('button', {type: 'button', class: 'button outline', onclick: () => model.retryBanks()},
            el('span', {}, text('synqt_sheet_try_again')));
        const wrap = el('div', {class: 'field banks-failed', role: 'group', 'aria-labelledby': id},
            el('div', {class: 'label', id}, text(formField.label)), errorBanner(text('synqt_sheet_banks_failed')), retry);
        missing.set(formField.path, {formField, wrap, retry, stop: undefined});
        return wrap;
    }

    const pay = el('button', {
        type: 'button',
        class: 'button',
        onclick: () => model.pay()
    }, text('synqt_sheet_pay', model.summary.amount));
    footer.append(pay);

    function update() {
        if (model.next && !nextBuilt) buildNext(model.next);
        for (const detail of details) detail.hidden = model.allFilledIn;
        for (const heading of headings) heading.el.hidden = !model.inputs.some((formField) => formField.section === heading.section && model.visible(formField.path));
        for (const {el: box, questionIndex, radios} of questions) {
            box.hidden = !model.questionVisible(questionIndex);
            radios.forEach((radio, index) => (radio.checked = model.form.oneOfs[questionIndex].choices[index] === model.chosen[questionIndex]));
        }
        // The list loaded on Try again: each failed block becomes its field, and a provider typed for want of a list its dropdown.
        for (const [path, {formField, wrap, input}] of [...missing, ...fields]) {
            if (model.banksMissing(formField) || (input && (input.tagName === 'SELECT' || !model.options(formField)))) continue;
            const fresh = field(formField); // a typed code if SYNQT listed none, as on first load
            wrap.replaceWith(fresh);
            if (missing.get(path)?.retry === root.activeElement) fresh.querySelector('select, input').focus();
            missing.get(path)?.stop?.();
            missing.delete(path);
        }
        for (const entry of missing.values()) {
            entry.wrap.hidden = !model.visible(entry.formField.path);
            entry.retry.setAttribute('aria-disabled', String(model.loadingBanks));
            if (model.loadingBanks && !entry.stop) {
                const spinner = el('canvas', {class: 'spinner'});
                entry.retry.append(spinner);
                const stopSpin = orbitLoader(spinner);
                entry.stop = () => {
                    stopSpin();
                    spinner.remove();
                };
            }
            if (!model.loadingBanks && entry.stop) {
                entry.stop();
                entry.stop = undefined;
            }
        }
        for (const {formField, wrap, input, help} of fields.values()) {
            wrap.hidden = !model.visible(formField.path);
            const value = model.values[formField.path] ?? '';
            if (input.value !== value) input.value = value;
            const error = model.marks[formField.path];
            help.textContent = error ?? model.hint(formField);
            help.classList.toggle('error', error !== undefined);
            input.setAttribute('aria-invalid', String(error !== undefined));
        }
        banner.hidden = !model.banner;
        banner.replaceChildren(el('span', {html: icon('warning')}).firstChild, el('span', {}, model.banner ?? ''));
        nextView.querySelector('.app-problem')?.replaceChildren(...(model.appProblem ? [errorBanner(model.appProblem)] : []));
        toast.textContent = model.toast ?? '';
        // While a payment is sent the processing view covers the sheet, and nothing under it can be reached by keyboard.
        processing.hidden = !model.processing;
        for (const part of [header, body, footer]) part.inert = model.processing;
        if (model.processing && !stopLoader) stopLoader = orbitLoader(loader);
        if (!model.processing && stopLoader) {
            stopLoader();
            stopLoader = undefined;
        }
        const request = model.focusRequest;
        if (request && request.count !== focusCount) {
            focusCount = request.count;
            const target = request.path === 'banner' ? banner : fields.get(request.path)?.input ?? missing.get(request.path)?.retry;
            queueMicrotask(() => {
                target?.focus({preventScroll: true});
                target?.scrollIntoView({block: 'center', behavior: 'smooth'});
            });
        }
    }

    function summaryCard(amount, showReference, secure = false) {
        const summary = model.summary;
        return el('div', {class: 'card'},
            // Eyebrow, not brand magenta: magenta on the light panel is 2.89:1.
            el('div', {class: 'eyebrow'}, text('synqt_sheet_amount_due')),
            el('div', {class: 'amount'}, amount),
            el('hr', {class: 'rule'}),
            summary.merchant && row(text('synqt_sheet_paying'), summary.merchant),
            row(text('synqt_sheet_payment_method'), summary.method),
            showReference && row(text('synqt_sheet_reference'), summary.reference),
            secure && el('div', {class: 'secure'}, el('span', {html: icon('lock', 16)}).firstChild, text('synqt_sheet_secure_checkout')));
    }

    /** A label and value; with `copy`, a button that copies that text. With `copyColumn` every row keeps the button's column. */
    function row(label, value, copy, copyColumn = false) {
        const button = copy !== undefined
            ? el('button', {
                type: 'button',
                class: 'icon-button muted',
                'aria-label': text('synqt_next_copy', label),
                html: icon('copy', 20),
                onclick: () => model.copyValue(label, copy)
            })
            : copyColumn && el('span', {class: 'copy-slot'});
        return el('div', {class: 'row'}, el('span', {class: 'label'}, label), el('span', {class: 'value'}, value), button);
    }

    /** What the payer does after SYNQT accepted the payment, for methods finished in another app or by bank transfer. */
    function buildNext(nextStep) {
        nextBuilt = true;
        const name = model.methodName;
        const transfer = nextStep.payInto;
        const amount = nextStep.amountToPay ? String(nextStep.amountToPay) : model.summary.amount;
        const qr = nextStep.qrCodeImageURL && QR_IMAGE.test(nextStep.qrCodeImageURL) ? nextStep.qrCodeImageURL : undefined;
        // On a computer the QR code is the way to pay; the app link is offered there only when there is no QR code.
        const offerApp = nextStep.appLink && !isUnsafeLink(nextStep.appLink) && (coarse || !qr);
        const how = transfer ? text('synqt_next_transfer')
            : offerApp && qr ? text('synqt_next_open_or_scan', name)
                : offerApp ? text('synqt_next_open', name)
                    : text(coarse ? 'synqt_next_scan' : 'synqt_next_scan_desktop', name);
        // A transfer reference that contains the order ID would read as a second, near-identical "Reference", so the order ID goes.
        const orderIdInReference = transfer && nextStep.reference?.includes(model.summary.reference);
        const reference = transfer ? nextStep.reference : undefined;
        const title = el('h2', {
            class: 'title',
            tabindex: '-1'
        }, transfer ? text('synqt_next_transfer_title') : text('synqt_next_title', name));
        // append() would write false and undefined out as text, so the parts a method lacks are dropped first.
        nextView.append(...[
            summaryCard(amount, !orderIdInReference),
            (reference || nextStep.expiresAt) && referenceCard(reference, nextStep.expiresAt),
            title,
            el('p', {class: 'muted intro'}, how),
            nextStep.amountToPay && el('p', {class: 'strong num'}, text('synqt_next_pay_exactly', String(nextStep.amountToPay))),
            // A banking app wants the number alone, not "R100.00".
            transfer && transferCard(transfer, amount, nextStep.amountToPay?.plainAmount ?? model.summary.amount.replace(/[^0-9.]/g, '')),
            transfer && notice(),
            !transfer && nextStep.reference && el('p', {class: 'strong'}, text('synqt_next_reference', nextStep.reference)),
            qr && qrCode(qr),
            el('div', {class: 'app-problem'}),
        ].filter(Boolean));
        footer.replaceChildren(...[
            offerApp && el('button', {
                type: 'button',
                class: 'button',
                onclick: () => model.openApp()
            }, text('synqt_next_open_app', name)),
            el('button', {
                type: 'button',
                class: offerApp ? 'button outline' : 'button',
                onclick: () => model.close()
            }, text('synqt_next_done')),
        ].filter(Boolean));
        formView.hidden = true;
        nextView.hidden = false;
        body.scrollTop = 0;
        queueMicrotask(() => title.focus());
    }

    /** The countdown card at the top of every next step; for OFFLINE it leads with the reference the payer must quote. */
    function referenceCard(reference, expiresAt) {
        const card = el('div', {class: 'reference-card'});
        if (reference) {
            card.append(
                el('div', {class: 'eyebrow'}, text('synqt_next_reference_title')),
                el('div', {class: 'reference-line'},
                    el('span', {class: 'reference-value'}, reference),
                    el('button', {
                        type: 'button',
                        class: 'icon-button muted',
                        'aria-label': text('synqt_next_copy', text('synqt_sheet_reference')),
                        html: icon('copy', 20),
                        onclick: () => model.copyValue(text('synqt_sheet_reference'), reference)
                    })),
                el('p', {class: 'muted', style: 'font-size:.875rem'}, text('synqt_next_reference_needed')));
        }
        if (expiresAt && timeLeft(expiresAt) !== undefined) {
            if (reference) card.append(el('hr', {class: 'rule'}));
            const clock = el('div', {style: 'padding:8px 0'});
            const tick = () => {
                const left = timeLeft(expiresAt);
                if (left === '') {
                    clock.replaceChildren(el('p', {class: 'expired'}, text('synqt_next_expired')));
                    return;
                }
                // Screen readers get the whole line once, not a new number every second.
                clock.replaceChildren(el('div', {
                        class: 'eyebrow',
                        'aria-hidden': 'true'
                    }, text('synqt_next_time_left')),
                    el('div', {
                        class: 'countdown',
                        'aria-hidden': 'true'
                    }, el('span', {html: icon('timer', 28)}).firstChild, left),
                    el('span', {class: 'sr'}, `${text('synqt_next_time_left')} ${left.slice(0, 5)}`));
            };
            tick();
            timers.push(setInterval(tick, 1000));
            card.append(clock);
        }
        return card;
    }

    /** The bank details an OFFLINE payer types into their own banking app, each with a copy button. */
    function transferCard(account, amount, copyAmount) {
        // Branch is the primary detail and often repeats the bank code, so the bank code only stands in when there is no branch.
        const branch = shown(account.bankBranch) ? [text('synqt_next_branch'), account.bankBranch, account.bankBranch]
            : shown(account.bankCode) ? [text('synqt_next_bank_code'), account.bankCode, account.bankCode] : undefined;
        const rows = [
            shown(account.accountName) && [text('synqt_next_account_name'), account.accountName, account.accountName],
            shown(account.accountNumber) && [text('synqt_next_account_number'), account.accountNumber, account.accountNumber],
            shown(account.bankName) && [text('synqt_next_bank'), account.bankName],
            shown(account.accountType) && [text('synqt_next_account_type'), account.accountType],
            branch,
            [text('synqt_sheet_amount_due'), el('span', {class: 'num'}, amount), copyAmount],
        ].filter(Boolean);
        return el('div', {
            class: 'card',
            style: 'padding-top:0;margin:8px 0'
        }, ...rows.map(([label, value, copyValue]) => row(label, value, copyValue, true)));
    }

    /** What the payer must know before transferring. */
    function notice() {
        const items = ['synqt_next_notice_exact', 'synqt_next_notice_once', 'synqt_next_notice_fees', 'synqt_next_notice_own_account'];
        return el('div', {class: 'notice'}, el('h3', {}, text('synqt_next_notice_title')),
            ...items.map((key, index) => el('p', {class: 'muted'}, text('synqt_next_notice_item', index + 1, text(key)))));
    }

    /** SYNQT's QR image, on white in both themes because scanners need a light ground. */
    function qrCode(url) {
        const caption = el('p', {class: 'muted'}, text('synqt_next_qr_loading', model.methodName));
        const box = el('div', {class: 'qr-box'});
        const img = el('img', {
            src: url, alt: text('synqt_next_qr_description', model.methodName), width: '216', height: '216',
            onload: () => (caption.textContent = text('synqt_next_qr_caption', model.methodName)),
            onerror: () => {
                box.replaceWith(el('p', {class: 'muted'}, text('synqt_next_qr_failed')));
                caption.remove();
            },
        });
        box.append(img);
        return el('div', {class: 'qr'}, box, caption);
    }

    const lock = document.documentElement.style.overflow;
    return new Promise((resolve) => {
        model.onChange = update;
        model.copy = (value) => navigator.clipboard?.writeText(value).catch(() => {
        });
        model.announce = (message) => {
            live.textContent = '';
            if (message) setTimeout(() => (live.textContent = message), 50);
        };
        model.openLink = (link) => {
            if (isUnsafeLink(link)) return false;
            const popup = window.open(link, '_blank');
            if (popup) popup.opener = null;
            return !!popup;
        };
        model.onFinish = (result) => {
            timers.forEach(clearInterval);
            stopLoader?.();
            missing.forEach((entry) => entry.stop?.());
            model.onChange = () => {
            }; // a late reply from SYNQT changes nothing on screen
            dialog.close();
            host.remove();
            document.documentElement.style.overflow = lock;
            resolve(result);
        };
        // Escape closes the sheet as the close button does, except while a payment is being sent.
        dialog.addEventListener('cancel', (event) => {
            event.preventDefault();
            if (!model.processing) model.close();
        });
        // A repeated Escape without user activation fires a cancel that can't be prevented, and the dialog closes itself.
        dialog.addEventListener('close', () => {
            if (model._finished) return;
            if (model.processing) dialog.showModal();
            else model.close();
        });
        signal?.addEventListener('abort', () => model.finish(null), {once: true});
        document.body.append(host);
        document.documentElement.style.overflow = 'hidden';
        update();
        dialog.showModal();
        onPresented?.();
        model.start();
    });
}
