import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";
import Link from "next/link";

type ProductCard = Prisma.ProductGetPayload<{
  include: { images: true; variants: true };
}>;

export const dynamic = "force-dynamic";

export default async function TiendaPage() {
  const products: ProductCard[] = await prisma.product.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      images: true,
      variants: true,
    },
  });

  return (
    <main className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-semibold mb-6">Tienda</h1>
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.map((p) => {
          const img = p.images[0]?.url;
          return (
            <li key={p.id} className="border rounded-xl p-4">
              <Link href={`/tienda/${p.slug}`} className="block">
                {img ? (
                  // Puedes mantener <img> (es warning, no error) o migrar a next/image
                  <img
                    src={img}
                    alt={p.images[0]?.alt ?? p.title}
                    className="w-full h-56 object-cover rounded-lg border"
                  />
                ) : (
                  <div className="w-full h-56 grid place-items-center rounded-lg border bg-gray-50">
                    <span className="opacity-60 text-sm">Sin imagen</span>
                  </div>
                )}
                <div className="mt-3">
                  <h2 className="font-medium">{p.title}</h2>
                  <p className="opacity-70">
                    {new Intl.NumberFormat("es-ES", {
                      style: "currency",
                      currency: p.currency,
                    }).format(Number(p.price))}
                  </p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
