import { stripe } from "@/lib/stripe";

export default async function SuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { session_id } = await searchParams;
  let amount = 0;
  let currency = "eur";

  if (session_id) {
    const session = await stripe.checkout.sessions.retrieve(session_id);
    amount = (session.amount_total ?? 0) / 100;
    currency = (session.currency ?? "eur").toUpperCase();
  }

  return (
    <main className="container mx-auto px-4 py-16 text-center">
      <h1 className="text-3xl font-bold">¡Gracias por tu compra!</h1>
      <p className="mt-2 opacity-80">Hemos recibido tu pedido correctamente.</p>
      {amount > 0 && (
        <p className="mt-4 text-lg font-medium">
          Importe: {amount.toFixed(2)} {currency}
        </p>
      )}
      <a
        href="/tienda"
        className="inline-block mt-8 rounded-lg bg-black text-white px-4 py-2"
      >
        Volver a la tienda
      </a>
    </main>
  );
}
