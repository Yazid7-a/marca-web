// src/lib/cart.ts
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";

const CART_COOKIE = "cartId";

// ---------- Tipos compuestos (para TypeScript) ----------
export type CartWithItems = Prisma.CartGetPayload<{
  include: {
    items: {
      include: {
        product: { include: { images: true } };
        variant: true;
      };
      orderBy: { id: "asc" };
    };
  };
}>;

export type ProductFull = Prisma.ProductGetPayload<{
  include: { images: true; variants: true };
}>;

// ---------- Lógica de carrito ----------
export async function getOrCreateCartId() {
  const jar = await cookies();
  let cartId = jar.get(CART_COOKIE)?.value;

  if (cartId) {
    const exists = await prisma.cart.findUnique({ where: { id: cartId } });
    if (exists) return cartId;
  }

  const cart = await prisma.cart.create({ data: {} });

  jar.set({
    name: CART_COOKIE,
    value: cart.id,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 días
  });

  return cart.id;
}

export async function getCartWithItems() {
  const jar = await cookies();
  const cartId = jar.get(CART_COOKIE)?.value;
  if (!cartId) return null;

  return prisma.cart.findUnique({
    where: { id: cartId },
    include: {
      items: {
        include: {
          product: { include: { images: { orderBy: { position: "asc" } } } },
          variant: true,
        },
        orderBy: { id: "asc" },
      },
    },
  });
}

export function computeUnitPrice(
  productPrice: Decimal | number,
  variantPriceDiff?: Decimal | number | null
) {
  const base = Number(productPrice);
  const diff = variantPriceDiff ? Number(variantPriceDiff) : 0;
  return base + diff;
}

export function computeTotals(items: { unitPrice: any; quantity: number }[]) {
  const subtotal = items.reduce(
    (acc, it) => acc + Number(it.unitPrice) * it.quantity,
    0
  );
  return { subtotal, total: subtotal };
}
