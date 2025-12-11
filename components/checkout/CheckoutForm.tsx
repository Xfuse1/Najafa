"use client";
// @ts-nocheck

import { FormEvent, useMemo, useState } from "react";
import { PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { CreditCard, Loader2, ShieldCheck } from "@/components/icons";

import { Button } from "@/components/ui/button";
import { PaymentStatus, useCartStore } from "@/store/use-cart-store";

interface CheckoutFormProps {
  clientSecret: string;
  returnUrl?: string;
}

const CheckoutForm = ({ clientSecret, returnUrl }: CheckoutFormProps) => {
  const stripe = useStripe();
  const elements = useElements();
  const { amount, currency, status, setStatus } = useCartStore();

  const [message, setMessage] = useState(null as string | null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const formattedTotal = useMemo(
    () =>
      new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: currency.toUpperCase(),
      }).format(amount / 100),
    [amount, currency],
  );

  const handleStatusUpdate = (nextStatus: any, nextMessage: string) => {
    setStatus(nextStatus);
    setMessage(nextMessage);
  };

  const handleSubmit = async (event: any) => {
    event.preventDefault();

    if (!stripe || !elements) {
      handleStatusUpdate("failed", "Stripe has not initialized yet.");
      return;
    }

    setIsSubmitting(true);
    handleStatusUpdate("processing", "");

  const { error, paymentIntent } = await stripe.confirmPayment({
  elements,
  confirmParams: {
    // 1. تأكد إن الرابط ده موجود (حتى لو صفحة فاضية)
    return_url: returnUrl ?? `${window.location.origin}/checkout/confirmation`,
    
    // 2. ضيف الجزء ده مهم جداً 👇
    payment_method_data: {
      billing_details: {
        name: "Test Customer", // أو هات الاسم من State لو عندك input للاسم
        email: "customer@example.com", // Stripe بيحتاج ده لو مفعل إرسال الفواتير
      },
    },
  },
  redirect: "if_required",
});

// 3. لو في خطأ، اطبعه في الكونسول عشان نشوفه
if (error) {
  console.log("Stripe Error Details:", error.message);
}

    if (error) {
      handleStatusUpdate(
        "failed",
        error.message ?? "Payment failed. Please try again.",
      );
      setIsSubmitting(false);
      return;
    }

    if (paymentIntent?.status === "succeeded") {
      handleStatusUpdate(
        "succeeded",
        "Payment successful! You will receive a confirmation email shortly.",
      );
    } else {
      handleStatusUpdate(
        "processing",
        "Payment processing. You will be notified upon completion.",
      );
    }

    setIsSubmitting(false);
  };

  return (
    <div className="w-full max-w-xl rounded-2xl border border-border bg-card p-6 shadow-sm">
      <div className="mb-6 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
          <ShieldCheck className="h-5 w-5" />
        </span>
        <div>
          <p className="text-sm text-muted-foreground">Secure Checkout</p>
          <p className="text-lg font-semibold">Total: {formattedTotal}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <PaymentElement
          id="payment-element"
          options={{
            layout: "tabs",
          }}
        />

        {message ? (
          <div className="rounded-md border border-muted bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
            {message}
          </div>
        ) : null}

        <Button
          type="submit"
          className="w-full"
          disabled={
            isSubmitting || status === "processing" || !clientSecret.length
          }
        >
          {isSubmitting ? (
            <span className="flex items-center justify-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Processing...
            </span>
          ) : (
            <span className="flex items-center justify-center gap-2">
              <CreditCard className="h-4 w-4" />
              Pay Now
            </span>
          )}
        </Button>
      </form>
    </div>
  );
};

export default CheckoutForm;
