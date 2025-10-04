// src/lib/cart.ts
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";

const CART_COOKIE = "cartId";

// ---------- Tipos compuestos ----------
export type CartItemWithProduct = Prisma.CartItemGetPayload<{
  include: {
    product: { include: { images: true } };
    variant: true;
  };
}>;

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

// ---------- Utilidades ----------
export function computeUnitPrice(
  productPrice: Decimal | number,
  variantPriceDiff?: Decimal | number | null
): number {
  const base = Number(productPrice);
  const diff = variantPriceDiff ? Number(variantPriceDiff) : 0;
  return base + diff;
}

export function computeTotals(items: CartItemWithProduct[]) {
  const subtotal = items.reduce(
    (acc, it) => acc + Number(it.unitPrice) * it.quantity,
    0
  );
  return { subtotal, total: subtotal };
}

// ---------- Lógica de carrito ----------
export async function getOrCreateCart(): Promise<CartWithItems> {
  const jar = await cookies();
  const existingId = jar.get(CART_COOKIE)?.value;

  if (existingId) {
    const found = await prisma.cart.findUnique({
      where: { id: existingId },
      include: {
        items: {
          include: {
            product: { include: { images: true } },
            variant: true,
          },
          orderBy: { id: "asc" },
        },
      },
    });
    if (found) return found;
  }

  const created = await prisma.cart.create({
    data: {},
    include: {
      items: {
        include: {
          product: { include: { images: true } },
          variant: true,
        },
        orderBy: { id: "asc" },
      },
    },
  });

  // cookie válida 30 días
  jar.set(CART_COOKIE, created.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  return created;
}

export async function getCartWithItems(): Promise<CartWithItems | null> {
  const jar = await cookies();
  const cartId = jar.get(CART_COOKIE)?.value;
  if (!cartId) return null;

  const cart = await prisma.cart.findUnique({
    where: { id: cartId },
    include: {
      items: {
        include: {
          // ordena imágenes por posición ascendente
          product: { include: { images: { orderBy: { position: "asc" } } } },
          variant: true,
        },
        orderBy: { id: "asc" },
      },
    },
  });

  return cart;
}
