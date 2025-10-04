import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  // Limpia datos previos (orden correcto por FK)
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.image.deleteMany();
  await prisma.variant.deleteMany();
  await prisma.product.deleteMany();

  const tee = await prisma.product.create({
    data: {
      slug: "camiseta-logo-negra",
      title: "Camiseta Logo Negra",
      description: "Camiseta de algodón orgánico con logo bordado.",
      price: 24.9,
      currency: "EUR",
      category: "camisetas",
      images: {
        create: [
          {
            url: "https://images.unsplash.com/photo-1520975922218-977f1e56a0d5?w=1200",
            alt: "Camiseta negra",
          },
        ],
      },
      variants: {
        create: [
          { name: "S", stock: 10 },
          { name: "M", stock: 15 },
          { name: "L", stock: 8 },
        ],
      },
    },
  });

  const hoodie = await prisma.product.create({
    data: {
      slug: "sudadera-capucha-gris",
      title: "Sudadera Capucha Gris",
      description: "Sudadera unisex, interior perchado, muy cómoda.",
      price: 49.9,
      currency: "EUR",
      category: "sudaderas",
      images: {
        create: [
          {
            url: "https://images.unsplash.com/photo-1520975657284-579ce9a9c32a?w=1200",
            alt: "Sudadera gris",
          },
        ],
      },
      variants: {
        create: [
          { name: "S", stock: 4 },
          { name: "M", stock: 6 },
          { name: "L", stock: 2 },
        ],
      },
    },
  });

  console.log("Seed OK:", { tee: tee.slug, hoodie: hoodie.slug });
}

try {
  await main();
} catch (e) {
  console.error(e);
  process.exit(1);
} finally {
  await prisma.$disconnect();
}
