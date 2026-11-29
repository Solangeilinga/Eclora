import { createHash } from "node:crypto";
import { Router } from "express";
import { ContentType, Prisma, PublicationStatus, SensitivityLevel } from "@prisma/client";
import { requireAdmin, requireAuth } from "./auth.js";
import { prisma } from "./prisma.js";

const router = Router();

function routeParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}
router.use(requireAuth, requireAdmin);

const statuses = Object.values(PublicationStatus);
const contentTypes = Object.values(ContentType);
const sensitivities = Object.values(SensitivityLevel);

function isSlug(value: unknown): value is string {
  return typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

function requiredText(value: unknown, max = 180): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.trim().length <= max;
}

router.get("/universes", async (_request, response, next) => {
  try {
    const data = await prisma.universe.findMany({
      orderBy: { position: "asc" },
      include: { _count: { select: { journeys: true, lessons: true } } },
    });
    response.json({ data });
  } catch (error) { next(error); }
});

router.post("/universes", async (request, response, next) => {
  try {
    const { slug, title, description, position } = request.body ?? {};
    if (!isSlug(slug) || !requiredText(title, 100) || !requiredText(description, 500)) {
      response.status(400).json({ error: "Slug, titre et description valides requis." });
      return;
    }
    const data = await prisma.universe.create({
      data: {
        slug,
        title: title.trim(),
        description: description.trim(),
        position: Number.isInteger(position) ? position : 0,
      },
    });
    response.status(201).json({ data });
  } catch (error) { next(error); }
});

router.patch("/universes/:id", async (request, response, next) => {
  try {
    const body = request.body ?? {};
    const data: Prisma.UniverseUpdateInput = {};
    if (body.slug !== undefined) {
      if (!isSlug(body.slug)) { response.status(400).json({ error: "Slug invalide." }); return; }
      data.slug = body.slug;
    }
    if (body.title !== undefined) {
      if (!requiredText(body.title, 100)) { response.status(400).json({ error: "Titre invalide." }); return; }
      data.title = body.title.trim();
    }
    if (body.description !== undefined) {
      if (!requiredText(body.description, 500)) { response.status(400).json({ error: "Description invalide." }); return; }
      data.description = body.description.trim();
    }
    if (body.position !== undefined) {
      if (!Number.isInteger(body.position)) { response.status(400).json({ error: "Position invalide." }); return; }
      data.position = body.position;
    }
    if (body.isPublished !== undefined) {
      if (typeof body.isPublished !== "boolean") { response.status(400).json({ error: "isPublished doit être un booléen." }); return; }
      data.isPublished = body.isPublished;
    }
    const result = await prisma.universe.update({ where: { id: routeParam(request.params.id) }, data });
    response.json({ data: result });
  } catch (error) { next(error); }
});

router.get("/journeys", async (_request, response, next) => {
  try {
    const data = await prisma.journey.findMany({
      orderBy: [{ universe: { position: "asc" } }, { position: "asc" }],
      include: {
        universe: { select: { id: true, title: true, slug: true } },
        lessons: { orderBy: { position: "asc" }, select: { lessonId: true, position: true } },
        _count: { select: { lessons: true } },
      },
    });
    response.json({ data });
  } catch (error) { next(error); }
});

router.post("/journeys", async (request, response, next) => {
  try {
    const body = request.body ?? {};
    if (!isSlug(body.slug) || !requiredText(body.title, 120) || !requiredText(body.summary, 500) || typeof body.universeId !== "string") {
      response.status(400).json({ error: "Slug, titre, résumé et univers requis." });
      return;
    }
    const data = await prisma.journey.create({
      data: {
        slug: body.slug,
        title: body.title.trim(),
        summary: body.summary.trim(),
        universe: { connect: { id: body.universeId } },
        objective: typeof body.objective === "string" ? body.objective.trim().slice(0, 500) : null,
        estimatedDays: Number.isInteger(body.estimatedDays) && body.estimatedDays > 0 ? body.estimatedDays : null,
        position: Number.isInteger(body.position) ? body.position : 0,
      },
    });
    response.status(201).json({ data });
  } catch (error) { next(error); }
});

router.patch("/journeys/:id", async (request, response, next) => {
  try {
    const body = request.body ?? {};
    const data: Prisma.JourneyUpdateInput = {};
    if (body.slug !== undefined) {
      if (!isSlug(body.slug)) { response.status(400).json({ error: "Slug invalide." }); return; }
      data.slug = body.slug;
    }
    if (body.title !== undefined) {
      if (!requiredText(body.title, 120)) { response.status(400).json({ error: "Titre invalide." }); return; }
      data.title = body.title.trim();
    }
    if (body.summary !== undefined) {
      if (!requiredText(body.summary, 500)) { response.status(400).json({ error: "Résumé invalide." }); return; }
      data.summary = body.summary.trim();
    }
    if (body.objective !== undefined) data.objective = typeof body.objective === "string" ? body.objective.trim().slice(0, 500) : null;
    if (body.estimatedDays !== undefined) data.estimatedDays = Number.isInteger(body.estimatedDays) && body.estimatedDays > 0 ? body.estimatedDays : null;
    if (body.position !== undefined) {
      if (!Number.isInteger(body.position)) { response.status(400).json({ error: "Position invalide." }); return; }
      data.position = body.position;
    }
    if (body.status !== undefined) {
      if (!statuses.includes(body.status)) { response.status(400).json({ error: "Statut invalide." }); return; }
      if (body.status === PublicationStatus.PUBLISHED) {
        const publishedLessonCount = await prisma.journeyLesson.count({
          where: {
            journeyId: routeParam(request.params.id),
            lesson: { status: PublicationStatus.PUBLISHED, sensitivity: SensitivityLevel.GENERAL },
          },
        });
        if (publishedLessonCount === 0) {
          response.status(422).json({ error: "Ajoute au moins une leçon générale publiée avant de publier ce parcours." });
          return;
        }
      }
      data.status = body.status as PublicationStatus;
    }
    if (body.universeId !== undefined) {
      if (typeof body.universeId !== "string") { response.status(400).json({ error: "Univers invalide." }); return; }
      data.universe = { connect: { id: body.universeId } };
    }
    const result = await prisma.journey.update({ where: { id: routeParam(request.params.id) }, data });
    response.json({ data: result });
  } catch (error) { next(error); }
});

router.put("/journeys/:id/lessons", async (request, response, next) => {
  try {
    const lessonIds = request.body?.lessonIds;
    if (!Array.isArray(lessonIds) || lessonIds.length > 50 || lessonIds.some((id: unknown) => typeof id !== "string")) {
      response.status(400).json({ error: "La liste des leçons est invalide (50 maximum)." });
      return;
    }
    const uniqueIds = [...new Set(lessonIds as string[])];
    if (uniqueIds.length !== lessonIds.length) {
      response.status(400).json({ error: "Une même leçon ne peut pas être ajoutée deux fois." });
      return;
    }

    const journey = await prisma.journey.findUnique({
      where: { id: routeParam(request.params.id) },
      select: { id: true, universeId: true },
    });
    if (!journey) {
      response.status(404).json({ error: "Parcours introuvable." });
      return;
    }

    const lessons = await prisma.lesson.findMany({
      where: { id: { in: uniqueIds }, universeId: journey.universeId },
      select: { id: true },
    });
    if (lessons.length !== uniqueIds.length) {
      response.status(400).json({ error: "Toutes les leçons doivent appartenir au même univers que le parcours." });
      return;
    }

    await prisma.$transaction(async (transaction) => {
      await transaction.journeyLesson.deleteMany({ where: { journeyId: journey.id } });
      if (uniqueIds.length > 0) {
        await transaction.journeyLesson.createMany({
          data: uniqueIds.map((lessonId, index) => ({
            journeyId: journey.id,
            lessonId,
            position: index + 1,
          })),
        });
      }
    });

    response.json({ data: { journeyId: journey.id, lessonIds: uniqueIds } });
  } catch (error) { next(error); }
});

router.get("/lessons", async (_request, response, next) => {
  try {
    const data = await prisma.lesson.findMany({
      orderBy: [{ universe: { position: "asc" } }, { updatedAt: "desc" }],
      include: { universe: { select: { id: true, title: true, slug: true } }, _count: { select: { assets: true, progress: true } } },
    });
    response.json({ data });
  } catch (error) { next(error); }
});

router.post("/lessons", async (request, response, next) => {
  try {
    const body = request.body ?? {};
    if (!isSlug(body.slug) || !requiredText(body.title, 140) || !requiredText(body.summary, 600) || typeof body.universeId !== "string") {
      response.status(400).json({ error: "Slug, titre, résumé et univers requis." });
      return;
    }
    if (body.contentType !== undefined && !contentTypes.includes(body.contentType)) {
      response.status(400).json({ error: "Type de contenu invalide." });
      return;
    }
    if (body.requiresExpertReview !== undefined && typeof body.requiresExpertReview !== "boolean") { response.status(400).json({ error: "Le choix de revue experte est invalide." }); return; }
    if (body.sensitivity !== undefined && !sensitivities.includes(body.sensitivity)) {
      response.status(400).json({ error: "Niveau de sensibilité invalide." });
      return;
    }
    const minAge = body.recommendedMinAge == null ? null : body.recommendedMinAge;
    const maxAge = body.recommendedMaxAge == null ? null : body.recommendedMaxAge;
    if ((minAge !== null && (!Number.isInteger(minAge) || minAge < 13 || minAge > 120)) ||
        (maxAge !== null && (!Number.isInteger(maxAge) || maxAge < 13 || maxAge > 120)) ||
        (minAge !== null && maxAge !== null && minAge > maxAge)) {
      response.status(400).json({ error: "La tranche d'âge recommandée est invalide." });
      return;
    }
    const data = await prisma.lesson.create({
      data: {
        slug: body.slug,
        title: body.title.trim(),
        summary: body.summary.trim(),
        universe: { connect: { id: body.universeId } },
        contentMarkdown: typeof body.contentMarkdown === "string" ? body.contentMarkdown : null,
        contentType: (body.contentType as ContentType) ?? ContentType.ARTICLE,
        sensitivity: (body.sensitivity as SensitivityLevel) ?? SensitivityLevel.GENERAL,
        requiresExpertReview: body.requiresExpertReview === true,
        estimatedMinutes: Number.isInteger(body.estimatedMinutes) && body.estimatedMinutes > 0 ? body.estimatedMinutes : null,
        recommendedMinAge: minAge,
        recommendedMaxAge: maxAge,
      },
    });
    response.status(201).json({ data });
  } catch (error) { next(error); }
});

router.patch("/lessons/:id", async (request, response, next) => {
  try {
    const body = request.body ?? {};
    const current = await prisma.lesson.findUnique({ where: { id: routeParam(request.params.id) }, select: { title: true, summary: true, contentMarkdown: true, sensitivity: true, requiresExpertReview: true, reviewedAt: true, reviewedByName: true, reviewedByQualification: true, reviewNotes: true, status: true, recommendedMinAge: true, recommendedMaxAge: true, _count: { select: { assets: true } } } });
    if (!current) { response.status(404).json({ error: "Leçon introuvable." }); return; }

    const data: Prisma.LessonUpdateInput = {};
    if (body.slug !== undefined) {
      if (!isSlug(body.slug)) { response.status(400).json({ error: "Slug invalide." }); return; }
      data.slug = body.slug;
    }
    if (body.title !== undefined) {
      if (!requiredText(body.title, 140)) { response.status(400).json({ error: "Titre invalide." }); return; }
      data.title = body.title.trim();
    }
    if (body.summary !== undefined) {
      if (!requiredText(body.summary, 600)) { response.status(400).json({ error: "Résumé invalide." }); return; }
      data.summary = body.summary.trim();
    }
    if (body.contentMarkdown !== undefined) data.contentMarkdown = typeof body.contentMarkdown === "string" ? body.contentMarkdown : null;
    if (body.contentType !== undefined) {
      if (!contentTypes.includes(body.contentType)) { response.status(400).json({ error: "Type de contenu invalide." }); return; }
      data.contentType = body.contentType as ContentType;
    }
    if (body.sensitivity !== undefined) {
      if (!sensitivities.includes(body.sensitivity)) { response.status(400).json({ error: "Niveau de sensibilité invalide." }); return; }
      if (body.sensitivity !== SensitivityLevel.GENERAL && current.sensitivity === SensitivityLevel.GENERAL && current._count.assets > 0) {
        response.status(422).json({ error: "Retire d'abord les médias publics avant de rendre cette leçon personnelle ou sensible." });
        return;
      }
      data.sensitivity = body.sensitivity as SensitivityLevel;
    }
    if (body.estimatedMinutes !== undefined) data.estimatedMinutes = Number.isInteger(body.estimatedMinutes) && body.estimatedMinutes > 0 ? body.estimatedMinutes : null;
    const nextMinAge = body.recommendedMinAge === undefined ? current.recommendedMinAge : body.recommendedMinAge;
    const nextMaxAge = body.recommendedMaxAge === undefined ? current.recommendedMaxAge : body.recommendedMaxAge;
    if ((nextMinAge !== null && (!Number.isInteger(nextMinAge) || nextMinAge < 13 || nextMinAge > 120)) ||
        (nextMaxAge !== null && (!Number.isInteger(nextMaxAge) || nextMaxAge < 13 || nextMaxAge > 120)) ||
        (nextMinAge !== null && nextMaxAge !== null && nextMinAge > nextMaxAge)) {
      response.status(400).json({ error: "La tranche d'âge recommandée est invalide." });
      return;
    }
    if (body.recommendedMinAge !== undefined) data.recommendedMinAge = nextMinAge;
    if (body.recommendedMaxAge !== undefined) data.recommendedMaxAge = nextMaxAge;
    let nextStatus = body.status ?? current.status;
    const nextSensitivity = body.sensitivity ?? current.sensitivity;
    const nextRequiresExpertReview = body.requiresExpertReview ?? current.requiresExpertReview;
    if (body.requiresExpertReview !== undefined) {
      if (typeof body.requiresExpertReview !== "boolean") { response.status(400).json({ error: "Le choix de revue experte est invalide." }); return; }
      data.requiresExpertReview = body.requiresExpertReview;
    }
    const reviewMaterialChanged =
      (body.title !== undefined && body.title !== current.title) ||
      (body.summary !== undefined && body.summary !== current.summary) ||
      (body.contentMarkdown !== undefined && body.contentMarkdown !== current.contentMarkdown) ||
      (body.sensitivity !== undefined && body.sensitivity !== current.sensitivity) ||
      (body.requiresExpertReview !== undefined && body.requiresExpertReview !== current.requiresExpertReview) ||
      (body.recommendedMinAge !== undefined && body.recommendedMinAge !== current.recommendedMinAge) ||
      (body.recommendedMaxAge !== undefined && body.recommendedMaxAge !== current.recommendedMaxAge);
    const reviewSubmitted = Boolean(body.reviewedAt) &&
      typeof body.reviewedByName === "string" && body.reviewedByName.trim() &&
      typeof body.reviewedByQualification === "string" && body.reviewedByQualification.trim();
    const invalidatePreviousReview = (nextSensitivity !== SensitivityLevel.GENERAL || nextRequiresExpertReview) && reviewMaterialChanged && !reviewSubmitted;
    const nextReviewedAt = invalidatePreviousReview
      ? null
      : body.reviewedAt === null
        ? null
        : body.reviewedAt
          ? new Date(body.reviewedAt)
          : current.reviewedAt;
    const nextReviewerName = invalidatePreviousReview ? null : body.reviewedByName === undefined ? current.reviewedByName : body.reviewedByName;
    const nextReviewerQualification = invalidatePreviousReview ? null : body.reviewedByQualification === undefined ? current.reviewedByQualification : body.reviewedByQualification;
    if (invalidatePreviousReview) {
      if (current.status === PublicationStatus.PUBLISHED && body.status === undefined) {
        nextStatus = PublicationStatus.REVIEW;
        data.status = PublicationStatus.REVIEW;
      }
      data.reviewedAt = null;
      data.reviewedByName = null;
      data.reviewedByQualification = null;
      data.reviewNotes = null;
    }

    if (body.status !== undefined) {
      if (!statuses.includes(body.status)) { response.status(400).json({ error: "Statut invalide." }); return; }
      data.status = body.status as PublicationStatus;
    }
    if (nextStatus === PublicationStatus.PUBLISHED && (nextSensitivity !== SensitivityLevel.GENERAL || nextRequiresExpertReview) &&
        (!nextReviewedAt || typeof nextReviewerName !== "string" || !nextReviewerName.trim() ||
         typeof nextReviewerQualification !== "string" || !nextReviewerQualification.trim())) {
      response.status(422).json({ error: "Avant publication, indique la date, le nom et la qualification de la personne ayant relu ce contenu." });
      return;
    }
    if (body.reviewedByName !== undefined) {
      if (typeof body.reviewedByName !== "string" || body.reviewedByName.trim().length > 120) { response.status(400).json({ error: "Nom de la personne ayant relu le contenu invalide." }); return; }
      data.reviewedByName = body.reviewedByName.trim() || null;
    }
    if (body.reviewedByQualification !== undefined) {
      if (typeof body.reviewedByQualification !== "string" || body.reviewedByQualification.trim().length > 160) { response.status(400).json({ error: "Qualification de la personne ayant relu le contenu invalide." }); return; }
      data.reviewedByQualification = body.reviewedByQualification.trim() || null;
    }
    if (body.reviewNotes !== undefined) {
      if (typeof body.reviewNotes !== "string" || body.reviewNotes.length > 2000) { response.status(400).json({ error: "Notes de revue invalides." }); return; }
      data.reviewNotes = body.reviewNotes.trim() || null;
    }
    if (body.reviewedAt !== undefined) {
      const reviewedAt = body.reviewedAt === null ? null : new Date(body.reviewedAt);
      if (reviewedAt && Number.isNaN(reviewedAt.getTime())) { response.status(400).json({ error: "Date de revue invalide." }); return; }
      data.reviewedAt = reviewedAt;
    }
    if (body.universeId !== undefined) {
      if (typeof body.universeId !== "string") { response.status(400).json({ error: "Univers invalide." }); return; }
      data.universe = { connect: { id: body.universeId } };
    }
    const result = await prisma.lesson.update({ where: { id: routeParam(request.params.id) }, data });
    response.json({ data: result });
  } catch (error) { next(error); }
});

router.get("/quizzes", async (request, response, next) => {
  try {
    const lessonId = typeof request.query.lessonId === "string" ? request.query.lessonId : undefined;
    const data = await prisma.quiz.findMany({
      where: lessonId ? { lessonId } : {},
      orderBy: { updatedAt: "desc" },
      include: {
        lesson: { select: { id: true, title: true, slug: true, universe: { select: { title: true } } } },
        questions: {
          orderBy: { position: "asc" },
          include: { options: { orderBy: { position: "asc" }, select: { id: true, label: true, isCorrect: true, feedback: true, position: true } } },
        },
      },
    });
    response.json({ data });
  } catch (error) { next(error); }
});

router.put("/lessons/:lessonId/quiz", async (request, response, next) => {
  try {
    const lessonId = routeParam(request.params.lessonId);
    const body = request.body ?? {};
    if (!requiredText(body.title, 140) || !Array.isArray(body.questions) || body.questions.length < 1 || body.questions.length > 20) {
      response.status(400).json({ error: "Un titre et entre 1 et 20 questions sont requis." });
      return;
    }
    const questions = body.questions as unknown[];
    for (const [index, item] of questions.entries()) {
      if (!item || typeof item !== "object") {
        response.status(400).json({ error: `Question ${index + 1} invalide.` });
        return;
      }
      const question = item as { prompt?: unknown; options?: unknown };
      if (!requiredText(question.prompt, 500) || !Array.isArray(question.options) || question.options.length < 2 || question.options.length > 6) {
        response.status(400).json({ error: `La question ${index + 1} doit avoir un énoncé et 2 à 6 réponses.` });
        return;
      }
      const options = question.options as unknown[];
      if (options.some((option) => !option || typeof option !== "object" || !requiredText((option as { label?: unknown }).label, 240))) {
        response.status(400).json({ error: `Les réponses de la question ${index + 1} sont invalides.` });
        return;
      }
      if (options.filter((option) => (option as { isCorrect?: unknown }).isCorrect === true).length !== 1) {
        response.status(400).json({ error: `La question ${index + 1} doit avoir exactement une bonne réponse.` });
        return;
      }
    }

    const lesson = await prisma.lesson.findUnique({ where: { id: lessonId }, select: { id: true, sensitivity: true } });
    if (!lesson) { response.status(404).json({ error: "Leçon introuvable." }); return; }
    if (lesson.sensitivity !== SensitivityLevel.GENERAL) {
      response.status(422).json({ error: "Les quiz ne peuvent être associés qu'aux leçons générales pour le moment." });
      return;
    }

    const quiz = await prisma.quiz.upsert({
      where: { lessonId },
      create: {
        lessonId,
        title: body.title.trim(),
        questions: {
          create: questions.map((rawQuestion, position) => {
            const question = rawQuestion as { prompt: string; options: { label: string; isCorrect: boolean; feedback?: string }[] };
            return {
              prompt: question.prompt.trim(),
              position,
              options: {
                create: question.options.map((option, optionPosition) => ({
                  label: option.label.trim(),
                  isCorrect: option.isCorrect === true,
                  feedback: typeof option.feedback === "string" ? option.feedback.trim().slice(0, 500) : null,
                  position: optionPosition,
                })),
              },
            };
          }),
        },
      },
      update: {
        title: body.title.trim(),
        questions: {
          deleteMany: {},
          create: questions.map((rawQuestion, position) => {
            const question = rawQuestion as { prompt: string; options: { label: string; isCorrect: boolean; feedback?: string }[] };
            return {
              prompt: question.prompt.trim(),
              position,
              options: {
                create: question.options.map((option, optionPosition) => ({
                  label: option.label.trim(),
                  isCorrect: option.isCorrect === true,
                  feedback: typeof option.feedback === "string" ? option.feedback.trim().slice(0, 500) : null,
                  position: optionPosition,
                })),
              },
            };
          }),
        },
      },
      include: {
        questions: { orderBy: { position: "asc" }, include: { options: { orderBy: { position: "asc" } } } },
      },
    });
    response.json({ data: quiz });
  } catch (error) { next(error); }
});

router.delete("/lessons/:lessonId/quiz", async (request, response, next) => {
  try {
    const quiz = await prisma.quiz.findUnique({ where: { lessonId: routeParam(request.params.lessonId) }, select: { id: true } });
    if (!quiz) { response.status(404).json({ error: "Quiz introuvable." }); return; }
    await prisma.quiz.delete({ where: { id: quiz.id } });
    response.status(204).end();
  } catch (error) { next(error); }
});

router.get("/assets", async (request, response, next) => {
  try {
    const lessonId = typeof request.query.lessonId === "string" ? request.query.lessonId : undefined;
    const data = await prisma.contentAsset.findMany({
      where: lessonId ? { lessonId } : {},
      orderBy: { createdAt: "desc" },
      select: { id: true, lessonId: true, mediaType: true, publicId: true, format: true, version: true, durationSec: true, altText: true, caption: true, transcript: true, createdAt: true },
    });
    response.json({ data });
  } catch (error) { next(error); }
});

router.post("/assets", async (request, response, next) => {
  try {
    const body = request.body ?? {};
    if (typeof body.lessonId !== "string" || typeof body.publicId !== "string" || !body.publicId.trim()) {
      response.status(400).json({ error: "Leçon et identifiant du média requis." });
      return;
    }
    const mediaMap: Record<string, "IMAGE" | "VIDEO" | "AUDIO"> = {
      image: "IMAGE",
      video: "VIDEO",
      audio: "AUDIO",
    };
    const mediaType = mediaMap[body.mediaType];
    if (!mediaType) { response.status(400).json({ error: "Type de média invalide." }); return; }
    const lesson = await prisma.lesson.findUnique({ where: { id: body.lessonId }, select: { id: true, sensitivity: true } });
    if (!lesson) { response.status(404).json({ error: "Leçon introuvable." }); return; }
    if (lesson.sensitivity !== SensitivityLevel.GENERAL) {
      response.status(422).json({ error: "Le téléversement de médias personnels ou sensibles est désactivé tant que leur diffusion privée n'est pas implémentée." });
      return;
    }

    const data = await prisma.contentAsset.create({
      data: {
        lessonId: lesson.id,
        mediaType,
        publicId: body.publicId.trim(),
        format: typeof body.format === "string" ? body.format.slice(0, 20) : null,
        version: Number.isInteger(body.version) && body.version > 0 ? body.version : null,
        durationSec: Number.isInteger(body.durationSec) && body.durationSec > 0 ? body.durationSec : null,
        altText: typeof body.altText === "string" ? body.altText.trim().slice(0, 240) : null,
        caption: typeof body.caption === "string" ? body.caption.trim().slice(0, 500) : null,
        transcript: typeof body.transcript === "string" ? body.transcript.slice(0, 20000) : null,
      },
    });
    response.status(201).json({ data });
  } catch (error) { next(error); }
});

router.post("/media/signature", async (request, response) => {
  const mediaType = request.body?.mediaType;
  const lessonId = request.body?.lessonId;
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!["image", "video", "audio"].includes(mediaType)) {
    response.status(400).json({ error: "Type de média invalide." });
    return;
  }
  if (typeof lessonId !== "string") {
    response.status(400).json({ error: "Leçon requise pour téléverser un média." });
    return;
  }
  const lesson = await prisma.lesson.findUnique({ where: { id: lessonId }, select: { sensitivity: true } });
  if (!lesson) {
    response.status(404).json({ error: "Leçon introuvable." });
    return;
  }
  if (lesson.sensitivity !== SensitivityLevel.GENERAL) {
    response.status(422).json({ error: "Les médias personnels ou sensibles ne peuvent pas encore être téléversés." });
    return;
  }
  if (!cloudName || !apiKey || !apiSecret) {
    response.status(503).json({ error: "Cloudinary n'est pas encore configuré." });
    return;
  }

  const resourceType = mediaType === "image" ? "image" : "video";
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { folder: "eclora/lessons", timestamp };
  const toSign = Object.entries(params).sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => `${key}=${value}`).join("&");
  const signature = createHash("sha1").update(toSign + apiSecret).digest("hex");

  response.json({ data: { cloudName, apiKey, timestamp, folder: params.folder, resourceType, signature } });
});

export { router as adminRouter };
