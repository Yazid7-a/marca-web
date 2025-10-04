// src/lib/cartActions.ts
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getOrCreateCart, computeUnitPrice } from "@/lib/cart";
import type { Decimal } from "@prisma/client/runtime/library";

export async function addToCartAction(formData: FormData) {
  const productId = String(formData.get("productId") || "");
  const variantId = (formData.get("variantId") as string | null) ?? null;
  const qty = Math.max(1, Number(formData.get("quantity") ?? 1));

  // Producto base (precio/currency)
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, price: true, currency: true },
  });
  if (!product) throw new Error("Producto no encontrado");

  // Si hay variante, valida disponibilidad y toma su diff de precio
  let priceDiff: Decimal | number | null = null;
  if (variantId) {
    const variant = await prisma.variant.findUnique({
      where: { id: variantId },
      select: { id: true, available: true, stock: true, priceDiff: true },
    });
    if (!variant) throw new Error("Variante no válida");
    if (!variant.available || (variant.stock ?? 0) <= 0) {
      throw new Error("Variante agotada");
    }
    priceDiff = variant.priceDiff ?? null;
  }

  const unitPrice = computeUnitPrice(product.price, priceDiff);

  // Asegura carrito y obtén su id
  const cart = await getOrCreateCart();
  const cartId = cart.id;

  // Si ya existe misma línea (producto+variante), acumula cantidad
  const existing = await prisma.cartItem.findFirst({
    where: { cartId, productId, variantId: variantId ?? undefined },
    select: { id: true, quantity: true },
  });

  if (existing) {
    await prisma.cartItem.update({
      where: { id: existing.id },
      data: { quantity: existing.quantity + qty },
    });
  } else {
    await prisma.cartItem.create({
      data: {
        cartId,
        productId,
        variantId,
        quantity: qty,
        unitPrice,
        currency: product.currency,
      },
    });
  }

  revalidatePath("/carrito");
  redirect("/carrito");
}

export async function updateQtyAction(formData: FormData) {
  const itemId = String(formData.get("itemId") || "");
  const qty = Number(formData.get("quantity") ?? 1);

  if (!itemId) return;

  if (qty <= 0) {
    await prisma.cartItem.delete({ where: { id: itemId } });
  } else {
    await prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity: qty },
    });
  }
  revalidatePath("/carrito");
}

export async function removeItemAction(formData: FormData) {
  const itemId = String(formData.get("itemId") || "");
  if (!itemId) return;

  await prisma.cartItem.delete({ where: { id: itemId } });
  revalidatePath("/carrito");
}
