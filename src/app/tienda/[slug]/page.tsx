// src/app/tienda/[slug]/page.tsx
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { addToCartAction } from "@/lib/cartActions";
import type { ProductFull } from "@/lib/cart";

export default async function ProductPage({
  params,
}: {
  // En Next 15, params es un Promise
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const product = (await prisma.product.findUnique({
    where: { slug },
    include: {
      images: { orderBy: { position: "asc" } },
      variants: { orderBy: { name: "asc" } },
    },
  })) as ProductFull | null;

  if (!product) return notFound();

  const img = product.images[0];
  const firstVariant = product.variants[0];

  return (
    <main className="container mx-auto px-4 py-8 grid lg:grid-cols-2 gap-8">
      <div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {img && (
          <img
            src={img.url}
            alt={img.alt ?? product.title}
            className="w-full rounded-xl border object-cover"
          />
        )}
        <div className="mt-3 grid grid-cols-5 gap-2">
          {product.images.slice(0, 5).map((im) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={im.id}
              src={im.url}
              alt={im.alt ?? product.title}
              className="rounded-md border object-cover aspect-square"
            />
          ))}
        </div>
      </div>

      <div>
        <h1 className="text-3xl font-semibold">{product.title}</h1>
        <p className="mt-2 opacity-80">{product.description}</p>
        <div className="mt-4 text-xl font-medium">
          {Number(product.price).toFixed(2)} {product.currency}
        </div>

        {/* Formulario: Añadir al carrito */}
        <form action={addToCartAction} className="mt-6 space-y-3">
          <input type="hidden" name="productId" value={product.id} />

          <label className="block text-sm font-medium">Variante</label>
          <select
            name="variantId"
            defaultValue={firstVariant?.id}
            className="w-full rounded-lg border px-3 py-2"
          >
            {product.variants.map((v) => (
              <option
                key={v.id}
                value={v.id}
                disabled={!v.available || v.stock <= 0}
              >
                {v.name} {v.available && v.stock > 0 ? "" : "(Agotado)"}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <label className="text-sm">Cantidad</label>
            <input
              type="number"
              name="quantity"
              min={1}
              defaultValue={1}
              className="w-20 rounded-lg border px-3 py-2"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-black text-white py-3 font-medium hover:opacity-90 transition"
          >
            Añadir al carrito
          </button>
        </form>
      </div>
    </main>
  );
}
