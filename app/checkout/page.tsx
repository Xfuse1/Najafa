'use client';

import { useEffect, useMemo, useState, useRef } from "react"; // 1. اضف useRef
import { Elements } from "@stripe/react-stripe-js";
import { StripeElementsOptions } from "@stripe/stripe-js";
import { AlertTriangle, Loader2, RefreshCcw } from "@/components/icons";

import CheckoutForm from "@/components/checkout/CheckoutForm";
import { getStripe } from "@/lib/stripe";
import { useCartStore } from "@/store/use-cart-store";
import { Button } from "@/components/ui/button";

interface PaymentSheetResponse {
  clientSecret: string;
  error?: string;
}

const stripePromise = getStripe();

const CheckoutPage = () => {
  const { amount, currency } = useCartStore();

  const [clientSecret, setClientSecret] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null as string | null);
  
  // 2. تتبع هل تم بدء الطلب أم لا
  const isFetching = useRef(false);

  const fetchClientSecret = async () => {
    // 3. منع التكرار
    if (isFetching.current) return;
    isFetching.current = true;
    
    setIsLoading(true);
    setError(null);

    try {
      const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

      if (!baseUrl) {
        throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL environment value.");
      }

      const response = await fetch(`${baseUrl}/functions/v1/payment-sheet`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(anonKey ? { Authorization: `Bearer ${anonKey}` } : {}),
        },
        body: JSON.stringify({ amount, currency }),
      });

      const payload = (await response.json()) as PaymentSheetResponse;

      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to start checkout.");
      }

      setClientSecret(payload.clientSecret);
    } catch (fetchError) {
      const message =
        fetchError instanceof Error
          ? fetchError.message
          : "Unable to load payment sheet.";
      setError(message);
      setClientSecret("");
      // في حالة الخطأ، نسمح بإعادة المحاولة
      isFetching.current = false; 
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // 4. استدعاء الدالة
    void fetchClientSecret();
    
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // اجعل المصفوفة فارغة ليتم التنفيذ مرة واحدة عند فتح الصفحة

  const stripeOptions: StripeElementsOptions | undefined = useMemo(() => {
    if (!clientSecret) {
      return undefined;
    }

    return {
      clientSecret,
      appearance: {
        theme: "stripe", // جرب theme: 'stripe' بدلاً من flat أحياناً يكون أفضل
        variables: {
          colorPrimary: "#0f172a",
        },
      },
    };
  }, [clientSecret]);

  const formattedTotal = useMemo(() => {
    try {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: (currency || "USD").toUpperCase(),
      }).format((amount || 0) / 100);
    } catch (e) {
      return `${(amount || 0) / 100} ${currency ?? "USD"}`;
    }
  }, [amount, currency]);

  // ... باقي كود الـ return كما هو بدون تغيير
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-16">
      <div className="w-full max-w-3xl space-y-6">
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">Step 3 of 3</p>
          <h1 className="text-3xl font-semibold tracking-tight">
            Complete your payment
          </h1>
          <p className="text-base text-muted-foreground">
            Your payment is processed securely with Stripe.
          </p>
        </div>

        {/* Order summary */}
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <p className="text-sm text-muted-foreground">Order total</p>
              <p className="text-2xl font-semibold">{formattedTotal}</p>
            </div>

            <div className="text-sm text-muted-foreground md:text-right">
              <p className="">Payment method: Card</p>
              <p className="mt-1">Currency: {(currency || "USD").toUpperCase()}</p>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center gap-3 rounded-xl border border-dashed border-border bg-muted/30 px-4 py-6 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            Initializing payment sheet...
          </div>
        ) : error ? (
          <div className="space-y-4 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-6">
            <div className="flex items-center gap-3 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              <p className="font-medium">Could not start checkout</p>
            </div>
            <p className="text-sm text-destructive/80">{error}</p>
            <Button
              variant="outline"
              className="flex items-center gap-2"
              onClick={() => {
                 isFetching.current = false;
                 void fetchClientSecret();
              }}
            >
              <RefreshCcw className="h-4 w-4" />
              Try again
            </Button>
          </div>
        ) : stripeOptions ? (
          <Elements stripe={stripePromise} options={stripeOptions}>
            <CheckoutForm clientSecret={clientSecret} />
          </Elements>
        ) : null}
      </div>
    </main>
  );
};

export default CheckoutPage;