// @ts-nocheck
import Stripe from "https://esm.sh/stripe@15.11.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.44.4";
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

interface PaymentRequestBody {
  amount: number;
  currency: string;
}

interface PaymentIntentResponse {
  clientSecret: string;
}

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");
const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");

if (!stripeSecretKey) {
  console.error("Missing STRIPE_SECRET_KEY environment variable.");
}

const stripe = stripeSecretKey
  ? new Stripe(stripeSecretKey, {
      apiVersion: "2023-10-16",
    })
  : null;

const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  : null;

serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (!stripe) {
    return new Response(
      JSON.stringify({ error: "Stripe is not configured." }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      },
    );
  }

  try {
    const body = (await req.json()) as PaymentRequestBody;

    if (!body?.amount || typeof body.amount !== "number" || body.amount <= 0) {
      return new Response(
        JSON.stringify({ error: "Amount must be a positive number." }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        },
      );
    }

    if (!body?.currency || typeof body.currency !== "string") {
      return new Response(
        JSON.stringify({ error: "Currency is required." }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        },
      );
    }

    if (!supabase) {
      return new Response(
        JSON.stringify({ error: "Supabase is not configured." }),
        {
          status: 500,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        },
      );
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(body.amount),
      currency: body.currency.toLowerCase(),
      automatic_payment_methods: {
        enabled: true,
      },
    });

    const { error: insertError } = await supabase.from("orders").insert({
      payment_intent_id: paymentIntent.id,
      amount: body.amount,
      currency: body.currency.toLowerCase(),
      status: "pending",
    });

    if (insertError) {
      console.error("Failed to insert order:", insertError);

      return new Response(
        JSON.stringify({ error: "Failed to persist order." }),
        {
          status: 500,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        },
      );
    }

    const response: PaymentIntentResponse = {
      clientSecret: paymentIntent.client_secret ?? "",
    };

    return new Response(JSON.stringify(response), {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    console.error("Stripe payment intent creation failed:", error);

    return new Response(
      JSON.stringify({ error: "Failed to create payment intent." }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      },
    );
  }
});
