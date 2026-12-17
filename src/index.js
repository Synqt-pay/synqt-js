// @synqt/ui: the Synqt-branded payment sheet and the Payment Web App, on top of @synqt/core. Importing it adds the
// presentation methods to Payin and Synqt, and it re-exports the core API, so one script tag covers both.
import './payin.js';

export {Synqt, Payin, Money, SynqtAPIError, SynqtArgumentError, environments, validatePaymentMethod} from '@synqt/core';
