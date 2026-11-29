import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { Router, type Request, type Response, type NextFunction } from "express";
import { requireAuth } from "./auth.js";
import { prisma } from "./prisma.js";

const router = Router();

type MemberAgeBand = "TEEN_13_15" | "TEEN_16_17" | "ADULT_18_PLUS";

declare global {
  namespace Express {
    interface Request { memberAgeBand?: MemberAgeBand; }
  }
}

const ageBandBounds: Record<MemberAgeBand, { min: number; max: number }> = {
  TEEN_13_15: { min: 13, max: 15 },
  TEEN_16_17: { min: 16, max: 17 },
  ADULT_18_PLUS: { min: 18, max: 120 },
};

function ageRangeFilter(ageBand: MemberAgeBand) {
  const { min, max } = ageBandBounds[ageBand];
  return {
    AND: [
      { OR: [{ recommendedMinAge: null }, { recommendedMinAge: { lte: min } }] },
      { OR: [{ recommendedMaxAge: null }, { recommendedMaxAge: { gte: max } }] },
    ],
  };
}

async function requireAgeBand(request: Request, response: Response, next: NextFunction) {
  try {
    const profile = await prisma.userProfile.findUnique({
      where: { id: request.authUser!.id },
      select: { ageBand: true },
    });
    if (!profile?.ageBand || !(profile.ageBand in ageBandBounds)) {
      response.status(428).json({ error: "Choisis d'abord ta tranche d'âge pour accéder aux contenus adaptés." });
      return;
    }
    request.memberAgeBand = profile.ageBand as MemberAgeBand;
    next();
  } catch (error) { next(error); }
}

function routeParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

// Public catalogue: only content explicitly published by the editorial team.
router.get("/universes", requireAuth, requireAgeBand, async (request, response, next) => {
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
          where: { status: "PUBLISHED", ...ageRangeFilter(request.memberAgeBand!) },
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

router.get("/journeys", requireAuth, requireAgeBand, async (request, response, next) => {
  try {
    const journeys = await prisma.journey.findMany({
      where: { status: "PUBLISHED", universe: { isPublished: true }, ...ageRangeFilter(request.memberAgeBand!) },
      orderBy: [{ universe: { position: "asc" } }, { position: "asc" }],
      select: {
        id: true,
        slug: true,
        title: true,
        summary: true,
        estimatedDays: true,
        universe: { select: { slug: true, title: true } },
        _count: { select: { lessons: { where: { lesson: { status: "PUBLISHED", sensitivity: "GENERAL", ...ageRangeFilter(request.memberAgeBand!) } } } } },
      },
    });
    response.json({ data: journeys });
  } catch (error) {
    next(error);
  }
});

router.get("/journeys/:slug", requireAuth, requireAgeBand, async (request, response, next) => {
  try {
    const journey = await prisma.journey.findFirst({
      where: { slug: routeParam(request.params.slug), status: "PUBLISHED", universe: { isPublished: true }, ...ageRangeFilter(request.memberAgeBand!) },
      select: {
        id: true,
        slug: true,
        title: true,
        summary: true,
        objective: true,
        estimatedDays: true,
        universe: { select: { slug: true, title: true } },
        lessons: {
          where: { lesson: { status: "PUBLISHED", sensitivity: "GENERAL", ...ageRangeFilter(request.memberAgeBand!) } },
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

router.get("/lessons/:slug", requireAuth, requireAgeBand, async (request, response, next) => {
  try {
    const lesson = await prisma.lesson.findFirst({
      where: {
        slug: routeParam(request.params.slug),
        status: "PUBLISHED",
        sensitivity: "GENERAL",
        ...ageRangeFilter(request.memberAgeBand!),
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

function journalEncryptionKey(): Buffer | null {
  const encoded = process.env.JOURNAL_ENCRYPTION_KEY;
  if (!encoded) return null;
  const key = Buffer.from(encoded, "base64");
  return key.length === 32 ? key : null;
}

function preventJournalCaching(response: Response) {
  response.setHeader("Cache-Control", "private, no-store, max-age=0");
  response.setHeader("Pragma", "no-cache");
}

function journalKey(): Buffer | null {
  if (process.env.JOURNAL_ENABLED !== "true") return null;
  return journalEncryptionKey();
}

function encryptJournalContent(content: string, key: Buffer) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(content, "utf8"), cipher.final()]);
  return { encryptedContent: encrypted.toString("base64"), iv: iv.toString("base64"), authTag: cipher.getAuthTag().toString("base64") };
}

function decryptJournalContent(entry: { encryptedContent: string; iv: string; authTag: string }, key: Buffer) {
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(entry.iv, "base64"));
  decipher.setAuthTag(Buffer.from(entry.authTag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(entry.encryptedContent, "base64")), decipher.final()]).toString("utf8");
}

router.get("/me/journal", requireAuth, async (request, response, next) => {
  preventJournalCaching(response);
  try {
    const key = journalKey();
    if (!key) { response.status(503).json({ error: "Le chiffrement du journal n’est pas configuré." }); return; }
    const entries = await prisma.journalEntry.findMany({ where: { userId: request.authUser!.id }, orderBy: { updatedAt: "desc" }, select: { id: true, encryptedContent: true, iv: true, authTag: true, createdAt: true, updatedAt: true } });
    response.json({ data: entries.map((entry) => ({ id: entry.id, content: decryptJournalContent(entry, key), createdAt: entry.createdAt, updatedAt: entry.updatedAt })) });
  } catch (error) { next(error); }
});

router.post("/me/journal", requireAuth, async (request, response, next) => {
  preventJournalCaching(response);
  try {
    const key = journalKey(); const content = request.body?.content;
    if (!key) { response.status(503).json({ error: "Le chiffrement du journal n’est pas configuré." }); return; }
    if (typeof content !== "string" || !content.trim() || content.length > 10000) { response.status(400).json({ error: "La note doit contenir entre 1 et 10 000 caractères." }); return; }
    await prisma.userProfile.upsert({ where: { id: request.authUser!.id }, create: { id: request.authUser!.id }, update: {}, select: { id: true } });
    const encrypted = encryptJournalContent(content, key);
    const entry = await prisma.journalEntry.create({ data: { userId: request.authUser!.id, ...encrypted }, select: { id: true, createdAt: true, updatedAt: true } });
    response.status(201).json({ data: entry });
  } catch (error) { next(error); }
});

router.patch("/me/journal/:id", requireAuth, async (request, response, next) => {
  preventJournalCaching(response);
  try {
    const key = journalKey(); const content = request.body?.content;
    if (!key) { response.status(503).json({ error: "Le chiffrement du journal n’est pas configuré." }); return; }
    if (typeof content !== "string" || !content.trim() || content.length > 10000) { response.status(400).json({ error: "La note doit contenir entre 1 et 10 000 caractères." }); return; }
    const encrypted = encryptJournalContent(content, key);
    const result = await prisma.journalEntry.updateMany({ where: { id: routeParam(request.params.id), userId: request.authUser!.id }, data: encrypted });
    if (result.count === 0) { response.status(404).json({ error: "Note introuvable." }); return; }
    response.json({ data: { id: routeParam(request.params.id) } });
  } catch (error) { next(error); }
});

router.delete("/me/journal/:id", requireAuth, async (request, response, next) => {
  preventJournalCaching(response);
  try {
    const result = await prisma.journalEntry.deleteMany({ where: { id: routeParam(request.params.id), userId: request.authUser!.id } });
    if (result.count === 0) { response.status(404).json({ error: "Note introuvable." }); return; }
    response.status(204).end();
  } catch (error) { next(error); }
});

// Profile and progress endpoints require a valid Supabase access token.
router.get("/me/export", requireAuth, async (request, response, next) => {
  preventJournalCaching(response);
  try {
    const userId = request.authUser!.id;
    const [profile, progress, journalEntries] = await Promise.all([
      prisma.userProfile.findUnique({ where: { id: userId }, select: { id: true, displayName: true, ageBand: true, createdAt: true, updatedAt: true } }),
      prisma.lessonProgress.findMany({
        where: { userId },
        orderBy: { startedAt: "desc" },
        select: { startedAt: true, completedAt: true, lesson: { select: { slug: true, title: true } } },
      }),
      prisma.journalEntry.findMany({
        where: { userId },
        orderBy: { updatedAt: "desc" },
        select: { id: true, encryptedContent: true, iv: true, authTag: true, createdAt: true, updatedAt: true },
      }),
    ]);

    const key = journalEncryptionKey();
    if (journalEntries.length > 0 && !key) {
      response.status(503).json({ error: "L'export du journal est temporairement indisponible : clé de chiffrement absente." });
      return;
    }
    response.json({
      data: {
        exportedAt: new Date().toISOString(),
        profile,
        progress,
        journalEntries: key ? journalEntries.map((entry) => ({
          id: entry.id,
          content: decryptJournalContent(entry, key),
          createdAt: entry.createdAt,
          updatedAt: entry.updatedAt,
        })) : [],
      },
    });
  } catch (error) { next(error); }
});

router.delete("/me/account", requireAuth, async (request, response, next) => {
  try {
    const supabaseUrl = process.env.SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceRoleKey) {
      response.status(503).json({ error: "La suppression complète du compte n'est pas configurée." });
      return;
    }

    // Remove application data first; related progress and journal entries cascade.
    await prisma.userProfile.deleteMany({ where: { id: request.authUser!.id } });

    const deletion = await fetch(`${supabaseUrl}/auth/v1/admin/users/${request.authUser!.id}`, {
      method: "DELETE",
      headers: { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}` },
    });
    if (!deletion.ok && deletion.status !== 404) {
      response.status(502).json({ error: "Les données Éclora ont été supprimées, mais la suppression du compte d'authentification doit être relancée." });
      return;
    }
    response.status(204).end();
  } catch (error) { next(error); }
});

router.get("/me", requireAuth, async (request, response, next) => {
  try {
    const profile = await prisma.userProfile.upsert({
      where: { id: request.authUser!.id },
      create: { id: request.authUser!.id, displayName: request.authUser!.displayName ?? null },
      update: {},
      select: { id: true, displayName: true, ageBand: true, ageBandCorrectionUsedAt: true, createdAt: true },
    });
    response.json({ data: profile });
  } catch (error) {
    next(error);
  }
});


router.get("/lessons/:slug/quiz", requireAuth, requireAgeBand, async (request, response, next) => {
  try {
    const quiz = await prisma.quiz.findFirst({
      where: {
        lesson: {
          slug: routeParam(request.params.slug),
          status: "PUBLISHED",
          sensitivity: "GENERAL",
          ...ageRangeFilter(request.memberAgeBand!),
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

router.post("/lessons/:slug/quiz/answer", requireAuth, requireAgeBand, async (request, response, next) => {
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
              slug: routeParam(request.params.slug),
              status: "PUBLISHED",
              sensitivity: "GENERAL",
              ...ageRangeFilter(request.memberAgeBand!),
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

router.get("/me/progress", requireAuth, requireAgeBand, async (request, response, next) => {
  try {
    const progress = await prisma.lessonProgress.findMany({
      where: { userId: request.authUser!.id, lesson: { status: "PUBLISHED", sensitivity: "GENERAL", ...ageRangeFilter(request.memberAgeBand!), universe: { isPublished: true } } },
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
    const ageBand = request.body?.ageBand;
    const validAgeBands = ["TEEN_13_15", "TEEN_16_17", "ADULT_18_PLUS"];
    if (displayName !== undefined && (typeof displayName !== "string" || displayName.trim().length > 40)) {
      response.status(400).json({ error: "Le nom affiché doit contenir au maximum 40 caractères." });
      return;
    }
    if (ageBand !== undefined && !validAgeBands.includes(ageBand)) {
      response.status(400).json({ error: "Tranche d'âge invalide. Éclora est accessible à partir de 13 ans." });
      return;
    }

    const userId = request.authUser!.id;
    const existing = await prisma.userProfile.findUnique({
      where: { id: userId },
      select: { ageBand: true, ageBandCorrectionUsedAt: true },
    });

    if (existing?.ageBand && ageBand !== undefined && ageBand !== existing.ageBand) {
      if (existing.ageBandCorrectionUsedAt) {
        response.status(403).json({ error: "La correction de ta tranche d'âge a déjà été utilisée. Pour une nouvelle correction, contacte l'équipe Éclora." });
        return;
      }
      const correction = await prisma.userProfile.updateMany({
        where: { id: userId, ageBand: existing.ageBand, ageBandCorrectionUsedAt: null },
        data: { ageBand, ageBandCorrectionUsedAt: new Date() },
      });
      if (correction.count !== 1) {
        response.status(409).json({ error: "Ta tranche d'âge vient d'être modifiée. Recharge ton profil avant de réessayer." });
        return;
      }
    }

    const profile = await prisma.userProfile.upsert({
      where: { id: userId },
      create: {
        id: userId,
        displayName: typeof displayName === "string" ? displayName.trim() || null : null,
        ageBand: ageBand ?? null,
      },
      update: {
        ...(displayName === undefined ? {} : { displayName: displayName.trim() || null }),
        ...(ageBand === undefined || existing?.ageBand ? {} : { ageBand }),
      },
      select: { id: true, displayName: true, ageBand: true, ageBandCorrectionUsedAt: true, createdAt: true, updatedAt: true },
    });
    response.json({ data: profile });
  } catch (error) { next(error); }
});

router.post("/progress/lessons/:lessonId/start", requireAuth, requireAgeBand, async (request, response, next) => {
  try {
    const lesson = await prisma.lesson.findFirst({
      where: { id: routeParam(request.params.lessonId), status: "PUBLISHED", sensitivity: "GENERAL", ...ageRangeFilter(request.memberAgeBand!), universe: { isPublished: true } },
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

router.post("/progress/lessons/:lessonId/complete", requireAuth, requireAgeBand, async (request, response, next) => {
  try {
    const lesson = await prisma.lesson.findFirst({
      where: { id: routeParam(request.params.lessonId), status: "PUBLISHED", sensitivity: "GENERAL", universe: { isPublished: true } },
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
