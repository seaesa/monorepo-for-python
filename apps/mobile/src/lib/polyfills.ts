// Must load before i18next (imported by @repo/*): Hermes may lack Intl.PluralRules.
// The polyfill only installs itself when the native implementation is missing.
import 'intl-pluralrules';
