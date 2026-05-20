import 'server-only'

/**
 * Tipoff — Stripe utilities + platform fee calculation
 *
 * Fee structure (per tech-architecture.md / README):
 *   Free tier:    1 active league or tournament, unlimited players, no payment collection
 *   Community:    2% + $0.50 per registration
 *   Standard:     4% + $0.50 per registration  ← default
 *   Premium:      5% + $1.00 per registration
 *   Tournaments:  5% (capped at $999)
 *   Pro add-on:   $49/mo (AI recaps, OCR, custom branding)
 *
 * Money flows directly to the director's Stripe account via Connect Standard.
 * Tipoff collects its cut as an application_fee_amount on the PaymentIntent.
 */
import Stripe from 'stripe'
import type { FeeTier } from '@/types/database'

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-06-20',
  typescript: true,
})

/* ─── Fee Calculation ────────────────────────────────────────────────────── */

const SEASON_FEES: Record<FeeTier, { percent: number; fixedCents: number }> = {
  community: { percent: 0.02, fixedCents: 50 },  // 2% + $0.50
  standard:  { percent: 0.04, fixedCents: 50 },  // 4% + $0.50
  premium:   { percent: 0.05, fixedCents: 100 }, // 5% + $1.00
}

const TOURNAMENT_RATE = 0.05
const TOURNAMENT_CAP_CENTS = 99900 // $999.00 cap

/**
 * Calculate Tipoff's platform fee for a registration.
 *
 * @param tier         - The org's fee tier (community | standard | premium)
 * @param amountCents  - Registration amount in cents
 * @param isTournament - Tournament registrations use a flat 5%, capped at $999
 * @returns Platform fee in cents
 */
export function calculatePlatformFee(
  tier: FeeTier,
  amountCents: number,
  isTournament = false
): number {
  if (isTournament) {
    return Math.min(
      Math.round(amountCents * TOURNAMENT_RATE),
      TOURNAMENT_CAP_CENTS
    )
  }
  const { percent, fixedCents } = SEASON_FEES[tier]
  return Math.round(amountCents * percent) + fixedCents
}

/**
 * Human-readable fee description for the UI.
 */
export function feeTierDescription(tier: FeeTier): string {
  const { percent, fixedCents } = SEASON_FEES[tier]
  return `${percent * 100}% + $${(fixedCents / 100).toFixed(2)} per registration`
}

/* ─── Checkout Session ───────────────────────────────────────────────────── */

export async function createRegistrationCheckout({
  leagueId,
  leagueName,
  playerId,
  teamId,
  amountCents,
  platformFeeCents,
  directorStripeAccountId,
  successUrl,
  cancelUrl,
  metadata = {},
}: {
  leagueId: string
  leagueName: string
  playerId?: string
  teamId?: string
  amountCents: number
  platformFeeCents: number
  directorStripeAccountId: string
  successUrl: string
  cancelUrl: string
  metadata?: Record<string, string>
}) {
  return stripe.checkout.sessions.create({
    mode: 'payment',
    payment_method_types: ['card'],
    line_items: [
      {
        price_data: {
          currency: 'usd',
          unit_amount: amountCents,
          product_data: {
            name: `${leagueName} — Registration`,
            description: 'League registration fee',
          },
        },
        quantity: 1,
      },
    ],
    payment_intent_data: {
      // Tipoff's cut — taken before transfer to director
      application_fee_amount: platformFeeCents,
      transfer_data: {
        destination: directorStripeAccountId,
      },
    },
    success_url: successUrl,
    cancel_url: cancelUrl,
    metadata: {
      league_id: leagueId,
      player_id: playerId ?? '',
      team_id: teamId ?? '',
      ...metadata,
    },
  })
}

/* ─── Stripe Connect ─────────────────────────────────────────────────────── */

/**
 * Create a new Stripe Connect Standard account for a director.
 */
export async function createConnectAccount(email: string) {
  return stripe.accounts.create({
    type: 'standard',
    email,
    metadata: { platform: 'tipoff' },
  })
}

/**
 * Generate an onboarding link to send the director through Stripe's KYC flow.
 */
export async function createConnectOnboardingLink(
  accountId: string,
  refreshUrl: string,
  returnUrl: string
) {
  return stripe.accountLinks.create({
    account: accountId,
    refresh_url: refreshUrl,
    return_url: returnUrl,
    type: 'account_onboarding',
  })
}

/**
 * Check if a Connect account has completed onboarding and can accept charges.
 */
export async function getConnectAccountStatus(accountId: string) {
  const account = await stripe.accounts.retrieve(accountId)
  return {
    chargesEnabled: account.charges_enabled,
    payoutsEnabled: account.payouts_enabled,
    detailsSubmitted: account.details_submitted,
  }
}

/* ─── Pro Subscription ───────────────────────────────────────────────────── */

export const PRO_PRICE_ID = process.env.STRIPE_PRO_PRICE_ID ?? ''
export const PRO_MONTHLY_CENTS = 4900 // $49.00/mo

export async function createProSubscriptionCheckout(
  customerId: string,
  successUrl: string,
  cancelUrl: string
) {
  return stripe.checkout.sessions.create({
    mode: 'subscription',
    customer: customerId,
    line_items: [{ price: PRO_PRICE_ID, quantity: 1 }],
    success_url: successUrl,
    cancel_url: cancelUrl,
  })
}
