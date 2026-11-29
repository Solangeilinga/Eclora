import { Router } from "express";
import { requireAuth } from "./auth.js";
import { prisma } from "./prisma.js";

const router = Router();

// Public catalogue: only content explicitly published by the editorial team.
router.get("/universes", async (_request, response, next) => {
  try {
    const universes = await prisma.universe.findMany({
      where: { isPublished: true },
      orderBy: { position: "asc" },
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        journeys: {
          where: { status: "PUBLISHED" },
          orderBy: { position: "asc" },
          select: {
            id: true,
            slug: true,
            title: true,
            summary: true,
            estimatedDays: true,
            _count: { select: { lessons: { where: { lesson: { status: "PUBLISHED", sensitivity: "GENERAL" } } } } },
          },
        },
      },
    });
    response.json({ data: universes });
  } catch (error) {
    next(error);
  }
});

router.get("/journeys", async (_request, response, next) => {
  try {
    const journeys = await prisma.journey.findMany({
      where: { status: "PUBLISHED", universe: { isPublished: true } },
      orderBy: [{ universe: { position: "asc" } }, { position: "asc" }],
      select: {
        id: true,
        slug: true,
        title: true,
        summary: true,
        estimatedDays: true,
        universe: { select: { slug: true, title: true } },
        _count: { select: { lessons: true } },
      },
    });
    response.json({ data: journeys });
  } catch (error) {
    next(error);
  }
});

router.get("/journeys/:slug", async (request, response, next) => {
  try {
    const journey = await prisma.journey.findFirst({
      where: { slug: request.params.slug, status: "PUBLISHED", universe: { isPublished: true } },
      select: {
        id: true,
        slug: true,
        title: true,
        summary: true,
        objective: true,
        estimatedDays: true,
        universe: { select: { slug: true, title: true } },
        lessons: {
          where: { lesson: { status: "PUBLISHED", sensitivity: "GENERAL" } },
          orderBy: { position: "asc" },
          select: {
            position: true,
            lesson: {
              select: {
                id: true,
                slug: true,
                title: true,
                summary: true,
                contentType: true,
                estimatedMinutes: true,
              },
            },
          },
        },
      },
    });

    if (!journey) {
      response.status(404).json({ error: "Parcours introuvable." });
      return;
    }
    response.json({ data: journey });
  } catch (error) {
    next(error);
  }
});

router.get("/lessons/:slug", async (request, response, next) => {
  try {
    const lesson = await prisma.lesson.findFirst({
      where: {
        slug: request.params.slug,
        status: "PUBLISHED",
        sensitivity: "GENERAL",
        universe: { isPublished: true },
      },
      select: {
        id: true,
        slug: true,
        title: true,
        summary: true,
        contentMarkdown: true,
        contentType: true,
        sensitivity: true,
        estimatedMinutes: true,
        assets: {
          orderBy: { position: "asc" },
          select: {
            id: true,
            mediaType: true,
            publicId: true,
            format: true,
            version: true,
            durationSec: true,
            altText: true,
            caption: true,
            transcript: true,
          },
        },
      },
    });

    if (!lesson) {
      response.status(404).json({ error: "Contenu introuvable." });
      return;
    }
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const assets = lesson.assets.map((asset) => {
      const resourceType = asset.mediaType === "IMAGE" ? "image" : "video";
      const version = asset.version ? "v" + asset.version + "/" : "";
      const extension = asset.format ? "." + asset.format : "";
      return {
        ...asset,
        url: cloudName
          ? `https://res.cloudinary.com/${cloudName}/${resourceType}/upload/${version}${asset.publicId}${extension}`
          : null,
      };
    });
    response.json({ data: { ...lesson, assets } });
  } catch (error) {
    next(error);
  }
});

// Profile and progress endpoints require a valid Supabase access token.
router.get("/me", requireAuth, async (request, response, next) => {
  try {
    const profile = await prisma.userProfile.upsert({
      where: { id: request.authUser!.id },
      create: { id: request.authUser!.id, displayName: request.authUser!.displayName ?? null },
      update: {},
      select: { id: true, displayName: true, createdAt: true },
    });
    response.json({ data: profile });
  } catch (error) {
    next(error);
  }
});


router.get("/lessons/:slug/quiz", async (request, response, next) => {
  try {
    const quiz = await prisma.quiz.findFirst({
      where: {
        lesson: {
          slug: request.params.slug,
          status: "PUBLISHED",
          sensitivity: "GENERAL",
          universe: { isPublished: true },
        },
      },
      select: {
        id: true,
        title: true,
        questions: {
          orderBy: { position: "asc" },
          select: {
            id: true,
            prompt: true,
            options: {
              orderBy: { position: "asc" },
              select: { id: true, label: true },
            },
          },
        },
      },
    });

    if (!quiz) {
      response.status(404).json({ error: "Quiz introuvable." });
      return;
    }
    response.json({ data: quiz });
  } catch (error) {
    next(error);
  }
});

router.post("/lessons/:slug/quiz/answer", requireAuth, async (request, response, next) => {
  try {
    const { questionId, optionId } = request.body ?? {};
    if (typeof questionId !== "string" || typeof optionId !== "string") {
      response.status(400).json({ error: "Une question et une réponse sont nécessaires." });
      return;
    }

    const option = await prisma.quizOption.findFirst({
      where: {
        id: optionId,
        questionId,
        question: {
          quiz: {
            lesson: {
              slug: request.params.slug,
              status: "PUBLISHED",
              sensitivity: "GENERAL",
              universe: { isPublished: true },
            },
          },
        },
      },
      select: { isCorrect: true, feedback: true },
    });

    if (!option) {
      response.status(404).json({ error: "Réponse introuvable pour cette question." });
      return;
    }

    response.json({
      data: {
        isCorrect: option.isCorrect,
        feedback: option.feedback,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get("/me/progress", requireAuth, async (request, response, next) => {
  try {
    const progress = await prisma.lessonProgress.findMany({
      where: { userId: request.authUser!.id, lesson: { status: "PUBLISHED", sensitivity: "GENERAL", universe: { isPublished: true } } },
      orderBy: { startedAt: "desc" },
      select: {
        startedAt: true,
        completedAt: true,
        lesson: {
          select: { id: true, slug: true, title: true, summary: true },
        },
      },
    });
    response.json({ data: progress });
  } catch (error) {
    next(error);
  }
});

router.patch("/me", requireAuth, async (request, response, next) => {
  try {
    const displayName = request.body?.displayName;
    if (displayName !== undefined && (typeof displayName !== "string" || displayName.trim().length > 40)) {
      response.status(400).json({ error: "Le nom affiché doit contenir au maximum 40 caractères." });
      return;
    }

    const profile = await prisma.userProfile.upsert({
      where: { id: request.authUser!.id },
      create: { id: request.authUser!.id, displayName: typeof displayName === "string" ? displayName.trim() || null : null },
      update: displayName === undefined ? {} : { displayName: displayName.trim() || null },
      select: { id: true, displayName: true, createdAt: true, updatedAt: true },
    });
    response.json({ data: profile });
  } catch (error) {
    next(error);
  }
});

router.post("/progress/lessons/:lessonId/start", requireAuth, async (request, response, next) => {
  try {
    const lesson = await prisma.lesson.findFirst({
      where: { id: request.params.lessonId, status: "PUBLISHED", sensitivity: "GENERAL", universe: { isPublished: true } },
      select: { id: true },
    });
    if (!lesson) {
      response.status(404).json({ error: "Leçon introuvable." });
      return;
    }

    await prisma.userProfile.upsert({
      where: { id: request.authUser!.id },
      create: { id: request.authUser!.id },
      update: {},
      select: { id: true },
    });

    const progress = await prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId: request.authUser!.id, lessonId: lesson.id } },
      create: { userId: request.authUser!.id, lessonId: lesson.id },
      update: {},
      select: { lessonId: true, startedAt: true, completedAt: true },
    });
    response.status(200).json({ data: progress });
  } catch (error) {
    next(error);
  }
});

router.post("/progress/lessons/:lessonId/complete", requireAuth, async (request, response, next) => {
  try {
    const lesson = await prisma.lesson.findFirst({
      where: { id: request.params.lessonId, status: "PUBLISHED", sensitivity: "GENERAL", universe: { isPublished: true } },
      select: { id: true },
    });
    if (!lesson) {
      response.status(404).json({ error: "Leçon introuvable." });
      return;
    }

    await prisma.userProfile.upsert({
      where: { id: request.authUser!.id },
      create: { id: request.authUser!.id },
      update: {},
      select: { id: true },
    });

    const progress = await prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId: request.authUser!.id, lessonId: lesson.id } },
      create: { userId: request.authUser!.id, lessonId: lesson.id, completedAt: new Date() },
      update: { completedAt: new Date() },
      select: { lessonId: true, startedAt: true, completedAt: true },
    });
    response.json({ data: progress });
  } catch (error) {
    next(error);
  }
});

export { router as apiRouter };
