/**
 * Version of the checkout consent line ("By placing this order you agree to our Terms & Conditions, Privacy Policy,
 * Returns Policy, Shipping Policy and Product Use Disclaimer", LegalConsentNote in src/modules/legal/ui/consent-note.tsx)
 * stored on every order (Order.consentVersion, with Order.consentAt). Bump it when the consent wording or the set of
 * linked policies changes materially, so each order records which text the customer accepted.
 *
 * History: 2026-12-16 first version · 2026-12-18 Privacy Policy: customer accounts (account data, sign-in records,
 * retention), the sf_consent and session cookies, Google Analytics 4 named.
 */
export const CHECKOUT_CONSENT_VERSION = "2026-12-18";
