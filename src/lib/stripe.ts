// src/lib/stripe.ts
import Stripe from "stripe";

const key = process.env.STRIPE_SECRET_KEY;
if (!key) throw new Error("Falta STRIPE_SECRET_KEY en .env");

export const stripe = new Stripe(key, {
  apiVersion: "2025-09-30.clover",
});
