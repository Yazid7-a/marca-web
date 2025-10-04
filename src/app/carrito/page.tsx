// src/app/carrito/page.tsx
import Link from "next/link";
import { getCartWithItems, computeTotals } from "@/lib/cart";
import type { CartWithItems } from "@/lib/cart";
import { removeItemAction, updateQtyAction } from "@/lib/cartActions";
import { startCheckoutAction } from "@/lib/checkoutActions";

export default async function CarritoPage() {
  const cart = await getCartWithItems();

  if (!cart || cart.items.length === 0) {
    return (
      <main className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-3xl font-bold">Tu carrito</h1>
        <p className="mt-2 opacity-70">Aún no hay productos.</p>
        <div className="mt-6">
          <Link
            href="/tienda"
            className="inline-block rounded-lg bg-black text-white px-4 py-2"
          >
            Ir a la tienda
          </Link>
        </div>
      </main>
    );
  }

  const { subtotal, total } = computeTotals(cart.items);

  return (
    <main className="container mx-auto px-4 py-8 grid lg:grid-cols-3 gap-10">
      <section className="lg:col-span-2 space-y-4">
        <h1 className="text-2xl font-semibold">Tu carrito</h1>

        {cart.items.map((it: CartWithItems["items"][number]) => {
          const img = it.product.images[0];
          const title = it.variant
            ? `${it.product.title} — ${it.variant.name}`
            : it.product.title;
          const unit = Number(it.unitPrice);

          return (
            <div
              key={it.id}
              className="flex items-center gap-4 border rounded-xl p-3"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {img && (
                <img
                  src={img.url}
                  alt={img.alt ?? it.product.title}
                  className="w-20 h-20 object-cover rounded-md border"
                />
              )}
              <div className="flex-1">
                <div className="font-medium">{title}</div>
                <div className="text-sm opacity-70">
                  {unit.toFixed(2)} {it.currency} / ud
                </div>

                <form
                  action={updateQtyAction}
                  className="mt-2 flex items-center gap-2"
                >
                  <input type="hidden" name="itemId" value={it.id} />
                  <input
                    type="number"
                    name="quantity"
                    min={0}
                    defaultValue={it.quantity}
                    className="w-24 rounded-lg border px-2 py-1"
                  />
                  <button className="rounded-lg border px-3 py-1 hover:bg-black/5">
                    Actualizar
                  </button>
                </form>
              </div>

              <form action={removeItemAction}>
                <input type="hidden" name="itemId" value={it.id} />
                <button className="text-sm opacity-70 hover:opacity-100">
                  Eliminar
                </button>
              </form>
            </div>
          );
        })}
      </section>

      <aside className="border rounded-xl p-4 h-fit">
        <h2 className="text-lg font-semibold mb-3">Resumen</h2>
        <div className="flex justify-between py-1 text-sm">
          <span>Subtotal</span>
          <span>{subtotal.toFixed(2)} EUR</span>
        </div>
        <div className="flex justify-between py-2 text-base font-medium border-t mt-2">
          <span>Total</span>
          <span>{total.toFixed(2)} EUR</span>
        </div>
        <aside className="border rounded-xl p-4 h-fit">
          <h2 className="text-lg font-semibold mb-3">Resumen</h2>
          <div className="flex justify-between py-1 text-sm">
            <span>Subtotal</span>
            <span>{subtotal.toFixed(2)} EUR</span>
          </div>
          <div className="flex justify-between py-2 text-base font-medium border-t mt-2">
            <span>Total</span>
            <span>{total.toFixed(2)} EUR</span>
          </div>

          <form action={startCheckoutAction}>
            <button className="mt-4 w-full rounded-lg bg-black text-white py-3 font-medium hover:opacity-90 transition">
              Proceder al pago
            </button>
          </form>

          <p className="mt-2 text-xs opacity-70">
            Pagos gestionados por Stripe (modo test).
          </p>
        </aside>
        <p className="mt-2 text-xs opacity-70">
          Añadiremos Stripe en el siguiente paso.
        </p>
      </aside>
    </main>
  );
}
