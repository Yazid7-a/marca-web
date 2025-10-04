import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { stripe } from "@/lib/stripe";
import type Stripe from "stripe";

export async function POST(req: NextRequest) {
  const sig = req.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!sig || !webhookSecret) {
    return NextResponse.json(
      { error: "Missing signature or webhook secret" },
      { status: 400 }
    );
  }

  const buf = await req.arrayBuffer();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      Buffer.from(buf),
      sig,
      webhookSecret
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: `Webhook Error: ${msg}` },
      { status: 400 }
    );
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;

    const sessionId = session.id;
    const amount = (session.amount_total ?? 0) / 100;
    const currency = (session.currency ?? "eur").toUpperCase();
    const cartId =
      (session.metadata?.cartId as string | undefined) ?? undefined;

    // Upsert de la order (idempotente por sessionId)
    const order = await prisma.order.upsert({
      where: { sessionId },
      update: { status: "paid", amount, currency, cartId },
      create: { sessionId, status: "paid", amount, currency, cartId },
    });

    if (order.stockAdjusted) {
      return NextResponse.json(
        { received: true, alreadyAdjusted: true },
        { status: 200 }
      );
    }

    // Ajuste de stock transaccional
    await prisma.$transaction(async (tx) => {
      if (cartId) {
        // Ruta preferida: restar stock desde nuestra BD (cart)
        const cart = await tx.cart.findUnique({
          where: { id: cartId },
          include: {
            items: {
              include: { variant: true },
            },
          },
        });

        if (cart?.items?.length) {
          for (const it of cart.items) {
            if (!it.variantId) continue;
            const current = await tx.variant.findUnique({
              where: { id: it.variantId },
              select: { stock: true },
            });
            if (!current) continue;
            const newStock = Math.max(0, (current.stock ?? 0) - it.quantity);
            await tx.variant.update({
              where: { id: it.variantId },
              data: { stock: newStock },
            });
          }
        }
      } else {
        // Fallback: leer line items de Stripe y usar metadata.variantId
        const lineItems = await stripe.checkout.sessions.listLineItems(
          sessionId,
          {
            limit: 100,
            expand: ["data.price.product"],
          }
        );

        for (const li of lineItems.data) {
          const price = li.price as Stripe.Price | null | undefined;
          let variantId: string | undefined;

          if (price?.product && typeof price.product !== "string") {
            const productObj = price.product as Stripe.Product;
            variantId =
              (productObj.metadata?.variantId as string | undefined) ??
              undefined;
          }

          const quantity = li.quantity ?? 0;

          if (!variantId || quantity <= 0) continue;

          const current = await tx.variant.findUnique({
            where: { id: variantId },
            select: { stock: true },
          });
          if (!current) continue;

          const newStock = Math.max(0, (current.stock ?? 0) - quantity);
          await tx.variant.update({
            where: { id: variantId },
            data: { stock: newStock },
          });
        }
      }

      await tx.order.update({
        where: { sessionId },
        data: { stockAdjusted: true },
      });
    });
  }

  return NextResponse.json({ received: true }, { status: 200 });
}
