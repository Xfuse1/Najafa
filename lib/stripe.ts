// @ts-nocheck
import { Stripe, loadStripe } from "@stripe/stripe-js";

interface StripeLoaderOptions {
  publishableKey?: string;
}

let stripePromise: Promise<Stripe | null> | undefined;

export const getStripe = (
  options?: StripeLoaderOptions,
): Promise<Stripe | null> => {
  if (!stripePromise) {
    const key =
      options?.publishableKey ?? process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;

    stripePromise = loadStripe(key ?? "");
  }

  return stripePromise;
};

export type { Stripe };
