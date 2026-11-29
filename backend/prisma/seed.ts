import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const universes = [
  {
    slug: "mon-corps-moi",
    title: "Mon corps, moi",
    description: "Comprendre les changements de son corps et apprendre à en prendre soin.",
    position: 1,
  },
  {
    slug: "ma-confiance",
    title: "Ma confiance",
    description: "Reconnaître sa valeur, s'affirmer et construire une image de soi plus sereine.",
    position: 2,
  },
  {
    slug: "mes-relations",
    title: "Mes relations",
    description: "Explorer le respect, la communication, les limites et le consentement.",
    position: 3,
  },
  {
    slug: "mon-intimite",
    title: "Mon intimité",
    description: "Mieux protéger sa vie privée et développer ses réflexes de sécurité.",
    position: 4,
  },
  {
    slug: "mon-evolution",
    title: "Mon évolution",
    description: "Avancer à son rythme grâce à la réflexion, aux habitudes et aux petits objectifs.",
    position: 5,
  },
];

async function main() {
  for (const universe of universes) {
    await prisma.universe.upsert({
      where: { slug: universe.slug },
      create: { ...universe, isPublished: true },
      update: {
        title: universe.title,
        description: universe.description,
        position: universe.position,
        isPublished: true,
      },
    });
  }
  console.log(`${universes.length} univers Éclora sont prêts.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
