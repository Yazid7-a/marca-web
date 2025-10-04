import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/db";
// import type Stripe from "stripe"; // <- solo si quieres tipar el fallback estrictamente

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

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      Buffer.from(buf),
      sig,
      webhookSecret
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: `Webhook Error: ${err.message}` },
      { status: 400 }
    );
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as any;
    const sessionId: string = session.id;
    const amount = (session.amount_total ?? 0) / 100;
    const currency = (session.currency ?? "eur").toUpperCase();
    const cartId: string | undefined = session.metadata?.cartId;

    // 1) Upsert del pedido (idempotente por sessionId)
    const order = await prisma.order.upsert({
      where: { sessionId },
      update: { status: "paid", amount, currency, cartId },
      create: { sessionId, status: "paid", amount, currency, cartId },
    });

    // 2) Si ya ajustamos stock antes, salimos
    if (order.stockAdjusted) {
      return NextResponse.json(
        { received: true, alreadyAdjusted: true },
        { status: 200 }
      );
    }

    // 3) Ajuste de stock (transaccional)
    await prisma.$transaction(async (tx) => {
      if (cartId) {
        // === Ruta preferida: restamos en base a nuestro carrito ===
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
            if (!it.variantId) continue; // si tuvieras productos sin variante, puedes manejar aquí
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
        // === Fallback: leer de Stripe los line_items y sacar variantId de product.metadata ===
        const lineItems = await stripe.checkout.sessions.listLineItems(
          sessionId,
          {
            limit: 100,
            expand: ["data.price.product"], // <— necesario para acceder a metadata del producto
          }
        );

        for (const li of lineItems.data) {
          const meta =
            li?.price?.product &&
            typeof li.price.product !== "string" &&
            (li.price.product as any).object === "product"
              ? (
                  li.price.product as {
                    metadata?: Record<string, string | undefined>;
                  }
                ).metadata
              : undefined;

          const variantId = meta?.variantId;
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

      // Marca que ya ajustamos stock (idempotencia)
      await tx.order.update({
        where: { sessionId },
        data: { stockAdjusted: true },
      });
    });
  }

  return NextResponse.json({ received: true }, { status: 200 });
}
