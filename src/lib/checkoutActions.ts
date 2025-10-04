// src/lib/checkoutActions.ts
"use server";

import { redirect } from "next/navigation";
import { stripe } from "@/lib/stripe";
import { getCartWithItems } from "@/lib/cart";

export async function startCheckoutAction() {
  const cart = await getCartWithItems();
  if (!cart || cart.items.length === 0) {
    throw new Error("El carrito está vacío");
  }

  const siteURL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  // Mapeo de líneas del carrito a line_items de Stripe
  const line_items = cart.items.map((it) => {
    const unit = Math.round(Number(it.unitPrice) * 100); // céntimos
    const name = it.variant
      ? `${it.product.title} — ${it.variant.name}`
      : it.product.title;
    const img = it.product.images[0]?.url;

    return {
      quantity: it.quantity,
      price_data: {
        currency: it.currency.toLowerCase(),
        unit_amount: unit,
        product_data: {
          name,
          images: img ? [img] : undefined,
          metadata: {
            productId: it.productId,
            variantId: it.variantId ?? "",
          },
        },
      },
    };
  });

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    line_items,
    success_url: `${siteURL}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${siteURL}/carrito`,
    metadata: {
      cartId: cart.id,
    },
  });

  if (!session.url) throw new Error("No se pudo crear la sesión de Stripe.");
  redirect(session.url);
}
