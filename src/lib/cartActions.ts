// src/lib/cartActions.ts
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getOrCreateCartId, computeUnitPrice } from "@/lib/cart";

export async function addToCartAction(formData: FormData) {
  const productId = String(formData.get("productId"));
  const variantId = (formData.get("variantId") as string) || null;
  const qty = Number(formData.get("quantity") ?? 1);

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw new Error("Producto no encontrado");

  let priceDiff: any = null;
  if (variantId) {
    const variant = await prisma.variant.findUnique({
      where: { id: variantId },
    });
    if (!variant) throw new Error("Variante no válida");
    if (!variant.available || variant.stock <= 0)
      throw new Error("Variante agotada");
    priceDiff = variant.priceDiff;
  }

  const unitPrice = computeUnitPrice(product.price, priceDiff);
  const cartId = await getOrCreateCartId();

  const existing = await prisma.cartItem.findFirst({
    where: { cartId, productId, variantId: variantId ?? undefined },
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
  const itemId = String(formData.get("itemId"));
  const qty = Number(formData.get("quantity"));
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
  const itemId = String(formData.get("itemId"));
  await prisma.cartItem.delete({ where: { id: itemId } });
  revalidatePath("/carrito");
}
