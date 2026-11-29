"use client";

import { FormEvent, useEffect, useState } from "react";
import { ArrowLeft, BookOpen, Check, FilePlus2, ImagePlus, Layers3, LoaderCircle, LogOut, Plus, RefreshCw, UploadCloud, Pencil, X } from "lucide-react";
import Link from "next/link";
import { createBrowserClient } from "@supabase/ssr";
import { apiRequest } from "@/lib/api";
import "./administration.css";

type Universe = { id: string; slug: string; title: string; description: string; isPublished?: boolean };
type Journey = { id: string; slug: string; title: string; summary: string; status: string; universe: { id: string; title: string }; lessons: { lessonId: string; position: number }[] };
type Lesson = { id: string; slug: string; title: string; summary: string; status: string; sensitivity: string; requiresExpertReview: boolean; contentType: string; contentMarkdown?: string | null; recommendedMinAge?: number | null; recommendedMaxAge?: number | null; reviewedAt?: string | null; reviewedByName?: string | null; reviewedByQualification?: string | null; reviewNotes?: string | null; universe: { id: string; title: string } };
type AdminQuiz = { id: string; title: string; lessonId: string; lesson: { title: string; slug: string; universe: { title: string } }; questions: { id: string; prompt: string; options: { id: string; label: string; isCorrect: boolean; feedback: string | null }[] }[] };
type QuizDraftQuestion = { prompt: string; options: { label: string; isCorrect: boolean; feedback: string }[] };
type UploadSignature = { cloudName: string; apiKey: string; timestamp: number; folder: string; resourceType: string; signature: string };

export default function AdministrationPage() {
  const [universes, setUniverses] = useState<Universe[]>([]);
  const [journeys, setJourneys] = useState<Journey[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [quizzes, setQuizzes] = useState<AdminQuiz[]>([]);
  const [editingQuizLessonId, setEditingQuizLessonId] = useState<string | null>(null);
  const [quizForm, setQuizForm] = useState({ lessonId: "", title: "", questions: [{ prompt: "", options: [{ label: "", isCorrect: true, feedback: "" }, { label: "", isCorrect: false, feedback: "" }] }] as QuizDraftQuestion[] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [reviewChecks, setReviewChecks] = useState<Record<string, boolean>>({});
  const [reviewDetails, setReviewDetails] = useState<Record<string, { name: string; qualification: string; notes: string }>>({});
  const [journeyLessonSelections, setJourneyLessonSelections] = useState<Record<string, string[]>>({});
  const [universeForm, setUniverseForm] = useState({ title: "", slug: "", description: "" });
  const [journeyForm, setJourneyForm] = useState({ title: "", slug: "", summary: "", universeId: "", estimatedDays: "7" });
  const [lessonForm, setLessonForm] = useState({ title: "", slug: "", summary: "", universeId: "", contentType: "ARTICLE", sensitivity: "GENERAL", requiresExpertReview: false, recommendedMinAge: "", recommendedMaxAge: "", contentMarkdown: "" });
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);

  async function refresh() {
    setError("");
    try {
      const [nextUniverses, nextJourneys, nextLessons, nextQuizzes] = await Promise.all([
        apiRequest<Universe[]>("/admin/universes"),
        apiRequest<Journey[]>("/admin/journeys"),
        apiRequest<Lesson[]>("/admin/lessons"),
        apiRequest<AdminQuiz[]>("/admin/quizzes"),
      ]);
      setUniverses(nextUniverses);
      setJourneys(nextJourneys);
      setLessons(nextLessons);
      setQuizzes(nextQuizzes);
      setJourneyLessonSelections(Object.fromEntries(nextJourneys.map((journey) => [journey.id, journey.lessons.map((item) => item.lessonId)] as const)));
      if (!journeyForm.universeId && nextUniverses[0]) setJourneyForm((value) => ({ ...value, universeId: nextUniverses[0].id }));
      if (!lessonForm.universeId && nextUniverses[0]) setLessonForm((value) => ({ ...value, universeId: nextUniverses[0].id }));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Impossible de charger les données d'administration.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void refresh(); }, []);

  async function submitForm(event: FormEvent<HTMLFormElement>, path: string, body: object, reset: () => void) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      await apiRequest(path, { method: "POST", body: JSON.stringify(body) });
      reset();
      setMessage("Élément enregistré. La liste a été actualisée.");
      await refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Enregistrement impossible.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleUniverse(universe: Universe) {
    setSaving(true);
    setError("");
    try {
      await apiRequest("/admin/universes/" + universe.id, {
        method: "PATCH",
        body: JSON.stringify({ isPublished: !universe.isPublished }),
      });
      setMessage(universe.isPublished ? "Univers masqué du catalogue." : "Univers publié dans le catalogue.");
      await refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Mise à jour impossible.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleJourney(journey: Journey) {
    setSaving(true);
    setError("");
    try {
      await apiRequest("/admin/journeys/" + journey.id, {
        method: "PATCH",
        body: JSON.stringify({ status: journey.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED" }),
      });
      setMessage(journey.status === "PUBLISHED" ? "Parcours repassé en brouillon." : "Parcours publié.");
      await refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Mise à jour impossible.");
    } finally {
      setSaving(false);
    }
  }

  async function saveJourneyLessons(journey: Journey) {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const lessonIds = journeyLessonSelections[journey.id] ?? [];
      await apiRequest("/admin/journeys/" + journey.id + "/lessons", {
        method: "PUT",
        body: JSON.stringify({ lessonIds }),
      });
      setMessage("Les étapes du parcours ont été enregistrées.");
      await refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Impossible d'enregistrer les étapes.");
    } finally {
      setSaving(false);
    }
  }

  function editLesson(lesson: Lesson) {
    setEditingLessonId(lesson.id);
    setLessonForm({
      title: lesson.title,
      slug: lesson.slug,
      summary: lesson.summary,
      universeId: lesson.universe.id,
      contentType: lesson.contentType,
      sensitivity: lesson.sensitivity,
      requiresExpertReview: lesson.requiresExpertReview,
      recommendedMinAge: lesson.recommendedMinAge == null ? "" : String(lesson.recommendedMinAge),
      recommendedMaxAge: lesson.recommendedMaxAge == null ? "" : String(lesson.recommendedMaxAge),
      contentMarkdown: lesson.contentMarkdown ?? "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveLesson(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError(""); setMessage("");
    try {
      const path = editingLessonId ? "/admin/lessons/" + editingLessonId : "/admin/lessons";
      await apiRequest(path, { method: editingLessonId ? "PATCH" : "POST", body: JSON.stringify({ ...lessonForm, recommendedMinAge: lessonForm.recommendedMinAge === "" ? null : Number(lessonForm.recommendedMinAge), recommendedMaxAge: lessonForm.recommendedMaxAge === "" ? null : Number(lessonForm.recommendedMaxAge) }) });
      setMessage(editingLessonId ? "Leçon mise à jour." : "Leçon créée en brouillon.");
      setEditingLessonId(null);
      setLessonForm((value) => ({ ...value, title: "", slug: "", summary: "", requiresExpertReview: false, recommendedMinAge: "", recommendedMaxAge: "", contentMarkdown: "" }));
      await refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Impossible d'enregistrer la leçon.");
    } finally { setSaving(false); }
  }

  async function publishLesson(lesson: Lesson) {
    const needsReview = lesson.sensitivity !== "GENERAL" || lesson.requiresExpertReview;
    const review = reviewDetails[lesson.id] ?? { name: "", qualification: "", notes: "" };
    if (needsReview && (!reviewChecks[lesson.id] || !review.name.trim() || !review.qualification.trim())) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await apiRequest("/admin/lessons/" + lesson.id, {
        method: "PATCH",
        body: JSON.stringify({
          status: "PUBLISHED",
          ...(needsReview ? { reviewedAt: new Date().toISOString(), reviewedByName: review.name, reviewedByQualification: review.qualification, reviewNotes: review.notes } : {}),
        }),
      });
      setMessage("Le contenu a été publié.");
      await refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Publication impossible.");
    } finally {
      setSaving(false);
    }
  }

  async function uploadMedia(file: File | undefined, lesson: Lesson, mediaType: "image" | "video" | "audio") {
    if (!file) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const signature = await apiRequest<UploadSignature>("/admin/media/signature", {
        method: "POST",
        body: JSON.stringify({ mediaType, lessonId: lesson.id }),
      });
      const form = new FormData();
      form.append("file", file);
      form.append("api_key", signature.apiKey);
      form.append("timestamp", String(signature.timestamp));
      form.append("folder", signature.folder);
      form.append("signature", signature.signature);

      const uploadResponse = await fetch(
        "https://api.cloudinary.com/v1_1/" + signature.cloudName + "/" + signature.resourceType + "/upload",
        { method: "POST", body: form },
      );
      const uploaded = await uploadResponse.json();
      if (!uploadResponse.ok) throw new Error(uploaded.error?.message || "Le téléversement Cloudinary a échoué.");

      await apiRequest("/admin/assets", {
        method: "POST",
        body: JSON.stringify({
          lessonId: lesson.id,
          mediaType,
          publicId: uploaded.public_id,
          format: uploaded.format,
          version: uploaded.version,
          durationSec: uploaded.duration ? Math.round(uploaded.duration) : null,
          altText: mediaType === "image" ? file.name : null,
        }),
      });
      setMessage("Média ajouté à « " + lesson.title + " ».");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Téléversement impossible.");
    } finally {
      setSaving(false);
    }
  }

  function loadQuiz(quiz: AdminQuiz) {
    setEditingQuizLessonId(quiz.lessonId);
    setQuizForm({ lessonId: quiz.lessonId, title: quiz.title, questions: quiz.questions.map((question) => ({ prompt: question.prompt, options: question.options.map((option) => ({ label: option.label, isCorrect: option.isCorrect, feedback: option.feedback ?? "" })) })) });
    setMessage("Modification du quiz : " + quiz.title);
    setError("");
    document.querySelector(".admin-quiz-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function resetQuizForm() {
    setEditingQuizLessonId(null);
    setQuizForm({ lessonId: "", title: "", questions: [{ prompt: "", options: [{ label: "", isCorrect: true, feedback: "" }, { label: "", isCorrect: false, feedback: "" }] }] });
    setMessage("Le formulaire est prêt pour un nouveau quiz.");
    setError("");
  }

  function addQuizQuestion() {
    setQuizForm((value) => ({ ...value, questions: [...value.questions, { prompt: "", options: [{ label: "", isCorrect: true, feedback: "" }, { label: "", isCorrect: false, feedback: "" }] }] }));
  }

  function updateQuizQuestion(index: number, patch: Partial<QuizDraftQuestion>) {
    setQuizForm((value) => ({ ...value, questions: value.questions.map((question, i) => i === index ? { ...question, ...patch } : question) }));
  }

  function updateQuizOption(questionIndex: number, optionIndex: number, patch: Partial<QuizDraftQuestion["options"][number]>) {
    setQuizForm((value) => ({ ...value, questions: value.questions.map((question, i) => i !== questionIndex ? question : { ...question, options: question.options.map((option, j) => j === optionIndex ? { ...option, ...patch } : option) }) }));
  }

  function addQuizOption(questionIndex: number) {
    setQuizForm((value) => ({ ...value, questions: value.questions.map((question, i) => i === questionIndex && question.options.length < 6 ? { ...question, options: [...question.options, { label: "", isCorrect: false, feedback: "" }] } : question) }));
  }
  
  function removeQuizOption(questionIndex: number, optionIndex: number) {
    setQuizForm((value) => ({
      ...value,
      questions: value.questions.map((question, i) => {
        if (i !== questionIndex || question.options.length <= 2) return question;
        const removedWasCorrect = question.options[optionIndex]?.isCorrect;
        const options = question.options.filter((_, j) => j !== optionIndex);
        if (removedWasCorrect && options[0]) options[0] = { ...options[0], isCorrect: true };
        return { ...question, options };
      }),
    }));
  }

  async function saveQuiz(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!quizForm.lessonId) return;
    setSaving(true); setError(""); setMessage("");
    try {
      await apiRequest("/admin/lessons/" + quizForm.lessonId + "/quiz", { method: "PUT", body: JSON.stringify({ title: quizForm.title, questions: quizForm.questions }) });
      setEditingQuizLessonId(quizForm.lessonId);
      setMessage("Quiz enregistré."); await refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Impossible d’enregistrer le quiz."); }
    finally { setSaving(false); }
  }

  async function deleteQuiz(quiz: AdminQuiz) {
    if (!window.confirm("Supprimer le quiz « " + quiz.title + " » ?")) return;
    setSaving(true); setError("");
    try { await apiRequest("/admin/lessons/" + quiz.lessonId + "/quiz", { method: "DELETE" }); setQuizzes((items) => items.filter((item) => item.id !== quiz.id)); if (editingQuizLessonId === quiz.lessonId) resetQuizForm(); setMessage("Quiz supprimé."); }
    catch (caught) { setError(caught instanceof Error ? caught.message : "Suppression impossible."); }
    finally { setSaving(false); }
  }
  async function signOut() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (url && key) {
      const supabase = createBrowserClient(url, key);
      await supabase.auth.signOut();
    }
    window.location.href = "/connexion";
  }

  return (
    <main className="admin-shell">
      <header className="admin-header">
        <Link href="/" className="admin-brand">éclora<span>.</span></Link>
        <div className="admin-header-actions">
          <Link href="/espace"><ArrowLeft size={15} /> Espace membre</Link>
          <button onClick={signOut}><LogOut size={15} /> Déconnexion</button>
        </div>
      </header>
      <section className="admin-content">
        <div className="admin-heading">
          <div><p className="admin-eyebrow">ESPACE ÉDITORIAL</p><h1>Administration <em>Éclora.</em></h1><p>Crée et organise les ressources qui seront proposées aux membres.</p></div>
          <button className="admin-refresh" onClick={() => void refresh()} disabled={loading}><RefreshCw size={16} /> Actualiser</button>
        </div>

        {message && <div className="admin-alert success"><Check size={16} /> {message}</div>}
        {error && <div className="admin-alert error" role="alert">{error}</div>}
        {loading ? <div className="admin-loading"><LoaderCircle className="spin" size={22} /> Chargement de l'administration...</div> : (
          <>
            <div className="admin-stats">
              <div><Layers3 size={18} /><strong>{universes.length}</strong><span>Univers</span></div>
              <div><BookOpen size={18} /><strong>{journeys.length}</strong><span>Parcours</span></div>
              <div><FilePlus2 size={18} /><strong>{lessons.length}</strong><span>Leçons</span></div>
            </div>

            <div className="admin-grid">
              <section className="admin-panel">
                <div className="admin-panel-title"><Layers3 size={18} /><div><h2>Créer un univers</h2><p>Les grandes thématiques d'Éclora.</p></div></div>
                <form onSubmit={(event) => void submitForm(event, "/admin/universes", universeForm, () => setUniverseForm({ title: "", slug: "", description: "" }))}>
                  <label>Titre<input required maxLength={100} value={universeForm.title} onChange={(e) => setUniverseForm({ ...universeForm, title: e.target.value })} placeholder="Ex. Ma confiance" /></label>
                  <label>Identifiant URL<input required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={universeForm.slug} onChange={(e) => setUniverseForm({ ...universeForm, slug: e.target.value })} placeholder="ma-confiance" /></label>
                  <label>Description<textarea required maxLength={500} value={universeForm.description} onChange={(e) => setUniverseForm({ ...universeForm, description: e.target.value })} rows={3} /></label>
                  <button className="admin-submit" disabled={saving}><Plus size={15} /> Créer l'univers</button>
                </form>
              </section>

              <section className="admin-panel">
                <div className="admin-panel-title"><BookOpen size={18} /><div><h2>Créer un parcours</h2><p>Un chemin d'apprentissage structuré.</p></div></div>
                <form onSubmit={(event) => void submitForm(event, "/admin/journeys", { ...journeyForm, estimatedDays: Number(journeyForm.estimatedDays) }, () => setJourneyForm((value) => ({ ...value, title: "", slug: "", summary: "" })))}>
                  <label>Univers<select required value={journeyForm.universeId} onChange={(e) => setJourneyForm({ ...journeyForm, universeId: e.target.value })}><option value="">Choisir un univers</option>{universes.map((u) => <option key={u.id} value={u.id}>{u.title}</option>)}</select></label>
                  <label>Titre<input required maxLength={120} value={journeyForm.title} onChange={(e) => setJourneyForm({ ...journeyForm, title: e.target.value })} /></label>
                  <label>Identifiant URL<input required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={journeyForm.slug} onChange={(e) => setJourneyForm({ ...journeyForm, slug: e.target.value })} placeholder="mon-parcours" /></label>
                  <label>Résumé<textarea required maxLength={500} rows={3} value={journeyForm.summary} onChange={(e) => setJourneyForm({ ...journeyForm, summary: e.target.value })} /></label>
                  <label>Durée indicative (jours)<input type="number" min="1" max="365" value={journeyForm.estimatedDays} onChange={(e) => setJourneyForm({ ...journeyForm, estimatedDays: e.target.value })} /></label>
                  <button className="admin-submit" disabled={saving || !universes.length}><Plus size={15} /> Créer le parcours</button>
                </form>
              </section>

              <section className="admin-panel admin-panel-wide">
                <div className="admin-panel-title"><FilePlus2 size={18} /><div><h2>{editingLessonId ? "Modifier une leçon" : "Créer une leçon"}</h2><p>Un article, un exercice, une vidéo ou un audio. Les nouvelles leçons sont enregistrées en brouillon.</p></div>{editingLessonId && <button type="button" className="admin-cancel-edit" onClick={() => { setEditingLessonId(null); setLessonForm((value) => ({ ...value, title: "", slug: "", summary: "", requiresExpertReview: false, contentMarkdown: "" })); }}><X size={14} /> Annuler</button>}</div>
                <form onSubmit={(event) => void saveLesson(event)}>
                  <div className="admin-form-columns">
                    <label>Univers<select required value={lessonForm.universeId} onChange={(e) => setLessonForm({ ...lessonForm, universeId: e.target.value })}><option value="">Choisir un univers</option>{universes.map((u) => <option key={u.id} value={u.id}>{u.title}</option>)}</select></label>
                    <label>Type<select value={lessonForm.contentType} onChange={(e) => setLessonForm({ ...lessonForm, contentType: e.target.value })}><option value="ARTICLE">Article</option><option value="VIDEO">Vidéo</option><option value="AUDIO">Audio</option><option value="EXERCISE">Exercice</option></select></label>
                    <label>Sensibilité<select value={lessonForm.sensitivity} onChange={(e) => setLessonForm({ ...lessonForm, sensitivity: e.target.value })}><option value="GENERAL">Général</option><option value="PERSONAL">Personnel</option><option value="SENSITIVE">Sensible</option></select></label><label className="admin-review-toggle"><input type="checkbox" checked={lessonForm.requiresExpertReview} onChange={(e) => setLessonForm({ ...lessonForm, requiresExpertReview: e.target.checked })} /> Relecture par une personne experte obligatoire (santé, psychologie, protection, droit…)</label><label>Âge minimum conseillé (indicatif, non bloquant)<input type="number" min="13" max="120" value={lessonForm.recommendedMinAge} onChange={(e) => setLessonForm({ ...lessonForm, recommendedMinAge: e.target.value })} placeholder="Facultatif" /></label><label>Âge maximum conseillé (indicatif, non bloquant)<input type="number" min="13" max="120" value={lessonForm.recommendedMaxAge} onChange={(e) => setLessonForm({ ...lessonForm, recommendedMaxAge: e.target.value })} placeholder="Facultatif" /></label>
                    <label>Titre<input required maxLength={140} value={lessonForm.title} onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })} /></label>
                    <label>Identifiant URL<input required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={lessonForm.slug} onChange={(e) => setLessonForm({ ...lessonForm, slug: e.target.value })} placeholder="titre-de-la-lecon" /></label>
                    <label className="admin-full">Résumé<textarea required maxLength={600} rows={2} value={lessonForm.summary} onChange={(e) => setLessonForm({ ...lessonForm, summary: e.target.value })} /></label>
                  </div>
                  <label>Contenu (Markdown)<textarea rows={8} value={lessonForm.contentMarkdown} onChange={(e) => setLessonForm({ ...lessonForm, contentMarkdown: e.target.value })} placeholder="Rédige ici le contenu de la leçon..." /></label>
                  <button className="admin-submit" disabled={saving || !universes.length}><Pencil size={15} /> {editingLessonId ? "Enregistrer les modifications" : "Créer le brouillon"}</button>
                </form>
              </section>
            </div>

            <div className="admin-grid admin-overview-grid">
              <section className="admin-panel">
                <div className="admin-panel-title"><Layers3 size={18} /><div><h2>Univers</h2><p>Contrôle leur visibilité dans le catalogue.</p></div></div>
                <div className="admin-simple-list">
                  {universes.map((universe) => <div className="admin-simple-row" key={universe.id}><div><strong>{universe.title}</strong><small>{universe.slug}</small></div><button onClick={() => void toggleUniverse(universe)} disabled={saving}>{universe.isPublished ? "Masquer" : "Publier"}</button></div>)}
                  {universes.length === 0 && <p className="admin-empty">Aucun univers créé.</p>}
                </div>
              </section>
              <section className="admin-panel">
                <div className="admin-panel-title"><BookOpen size={18} /><div><h2>Parcours</h2><p>Publie les parcours prêts à être proposés.</p></div></div>
                <div className="admin-simple-list">
                  {journeys.map((journey) => <div className="admin-journey-row" key={journey.id}>
                    <div className="admin-simple-row"><div><strong>{journey.title}</strong><small>{journey.universe.title} · {journey.status}</small></div><button onClick={() => void toggleJourney(journey)} disabled={saving}>{journey.status === "PUBLISHED" ? "Brouillon" : "Publier"}</button></div>
                    <details className="admin-journey-steps">
                      <summary>Associer les leçons ({(journeyLessonSelections[journey.id] ?? []).length})</summary>
                      <div className="admin-lesson-checks">
                        {lessons.filter((lesson) => lesson.universe.id === journey.universe.id).map((lesson) => <label key={lesson.id}><input type="checkbox" checked={(journeyLessonSelections[journey.id] ?? []).includes(lesson.id)} onChange={(event) => setJourneyLessonSelections((value) => ({ ...value, [journey.id]: event.target.checked ? [...(value[journey.id] ?? []), lesson.id] : (value[journey.id] ?? []).filter((id) => id !== lesson.id) }))} /> <span>{lesson.title}<small>{lesson.status}</small></span></label>)}
                        {lessons.filter((lesson) => lesson.universe.id === journey.universe.id).length === 0 && <p>Aucune leçon dans cet univers.</p>}
                      </div>
                      <button className="admin-save-steps" onClick={() => void saveJourneyLessons(journey)} disabled={saving}>Enregistrer les étapes</button>
                    </details>
                  </div>)}
                  {journeys.length === 0 && <p className="admin-empty">Aucun parcours créé.</p>}
                </div>
              </section>
            </div>

            <section className="admin-panel admin-list-panel admin-quiz-panel">
              <div className="admin-panel-title"><Check size={18} /><div><h2>Quiz des leçons</h2><p>Crée des questions et définis une seule bonne réponse pour chacune.</p></div></div>
              <div className="admin-quiz-existing">
                {quizzes.map((quiz) => <div className="admin-simple-row" key={quiz.id}><div><strong>{quiz.title}</strong><small>{quiz.lesson.title} · {quiz.questions.length} question(s)</small></div><div className="admin-quiz-actions"><button type="button" onClick={() => loadQuiz(quiz)}>Modifier</button><button type="button" onClick={() => void deleteQuiz(quiz)} disabled={saving}>Supprimer</button></div></div>)}
                {quizzes.length === 0 && <p className="admin-empty">Aucun quiz créé pour le moment.</p>}
              </div>
              <form className="admin-quiz-form" onSubmit={(event) => void saveQuiz(event)}>
                <label>Leçon<select required disabled={!!editingQuizLessonId} value={quizForm.lessonId} onChange={(event) => setQuizForm((value) => ({ ...value, lessonId: event.target.value }))}><option value="">Choisir une leçon générale</option>{lessons.filter((lesson) => lesson.sensitivity === "GENERAL" && (!quizzes.some((quiz) => quiz.lessonId === lesson.id) || editingQuizLessonId === lesson.id)).map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}</select></label>
                <label>Titre du quiz<input required maxLength={140} value={quizForm.title} onChange={(event) => setQuizForm((value) => ({ ...value, title: event.target.value }))} placeholder="Vérifier ce que j’ai retenu" /></label>
                {quizForm.questions.map((question, questionIndex) => <fieldset className="admin-quiz-question" key={questionIndex}>
                  <legend>Question {questionIndex + 1}</legend>
                  <label>Énoncé<textarea required maxLength={500} rows={2} value={question.prompt} onChange={(event) => updateQuizQuestion(questionIndex, { prompt: event.target.value })} /></label>
                  {question.options.map((option, optionIndex) => <div className="admin-quiz-option" key={optionIndex}><input required maxLength={240} value={option.label} onChange={(event) => updateQuizOption(questionIndex, optionIndex, { label: event.target.value })} placeholder={"Réponse " + (optionIndex + 1)} /><label><input type="radio" name={"correct-" + questionIndex} checked={option.isCorrect} onChange={() => setQuizForm((value) => ({ ...value, questions: value.questions.map((item, i) => i !== questionIndex ? item : { ...item, options: item.options.map((answer, j) => ({ ...answer, isCorrect: j === optionIndex })) }) }))} /> Bonne réponse</label><button type="button" className="admin-remove-option" onClick={() => removeQuizOption(questionIndex, optionIndex)} disabled={question.options.length <= 2} aria-label={"Retirer la réponse " + (optionIndex + 1)}>×</button></div>)}
                  <button type="button" className="admin-add-option" onClick={() => addQuizOption(questionIndex)} disabled={question.options.length >= 6}>Ajouter une réponse</button>
                  <label>Explication (facultatif)<textarea rows={2} maxLength={500} value={question.options.find((option) => option.isCorrect)?.feedback ?? ""} onChange={(event) => { const correctIndex = question.options.findIndex((option) => option.isCorrect); if (correctIndex >= 0) updateQuizOption(questionIndex, correctIndex, { feedback: event.target.value }); }} /></label>
                  {quizForm.questions.length > 1 && <button type="button" className="admin-remove-question" onClick={() => setQuizForm((value) => ({ ...value, questions: value.questions.filter((_, i) => i !== questionIndex) }))}>Retirer cette question</button>}
                </fieldset>)}
                <div className="admin-quiz-form-actions"><button type="button" className="admin-add-option" onClick={addQuizQuestion} disabled={quizForm.questions.length >= 20}>Ajouter une question</button><button className="admin-submit" disabled={saving || !quizForm.lessonId}>{saving ? "Enregistrement..." : editingQuizLessonId ? "Mettre à jour le quiz" : "Créer le quiz"}</button>{editingQuizLessonId && <button type="button" className="admin-cancel-edit" onClick={resetQuizForm} disabled={saving}>Annuler la modification</button>}</div>
              </form>
            </section>
            <section className="admin-panel admin-list-panel">
              <div className="admin-panel-title"><BookOpen size={18} /><div><h2>Bibliothèque des leçons</h2><p>Ajoute les médias et publie uniquement les contenus validés.</p></div></div>
              {lessons.length === 0 && <p className="admin-empty">Aucune leçon pour le moment. Crée ton premier brouillon ci-dessus.</p>}
              <div className="admin-lesson-list">
                {lessons.map((lesson) => <article className="admin-lesson" key={lesson.id}>
                  <div className="admin-lesson-info"><span>{lesson.universe.title} · {lesson.contentType} · {lesson.sensitivity}</span><h3>{lesson.title}</h3><p>{lesson.summary}</p><small>Statut : {lesson.status}</small></div>
                  <div className="admin-lesson-actions"><button type="button" className="admin-edit-lesson" onClick={() => editLesson(lesson)} disabled={saving}><Pencil size={14} /> Modifier</button>
                    <label className="admin-upload"><UploadCloud size={15} /> Image<input type="file" accept="image/*" disabled={saving} onChange={(e) => void uploadMedia(e.target.files?.[0], lesson, "image")} /></label>
                    <label className="admin-upload"><UploadCloud size={15} /> Vidéo<input type="file" accept="video/*" disabled={saving} onChange={(e) => void uploadMedia(e.target.files?.[0], lesson, "video")} /></label>
                    <label className="admin-upload"><UploadCloud size={15} /> Audio<input type="file" accept="audio/*" disabled={saving} onChange={(e) => void uploadMedia(e.target.files?.[0], lesson, "audio")} /></label>
                    {lesson.status !== "PUBLISHED" && <div className="admin-publish">
                      {(lesson.sensitivity !== "GENERAL" || lesson.requiresExpertReview) && <div className="admin-review-fields">
                         <label>Nom de la personne ayant relu<input type="text" maxLength={120} value={(reviewDetails[lesson.id] ?? { name: "", qualification: "", notes: "" }).name} onChange={(e) => setReviewDetails((value) => ({ ...value, [lesson.id]: { ...(value[lesson.id] ?? { name: "", qualification: "", notes: "" }), name: e.target.value } }))} placeholder="Nom et prénom" /></label>
                         <label>Qualification professionnelle<input type="text" maxLength={160} value={(reviewDetails[lesson.id] ?? { name: "", qualification: "", notes: "" }).qualification} onChange={(e) => setReviewDetails((value) => ({ ...value, [lesson.id]: { ...(value[lesson.id] ?? { name: "", qualification: "", notes: "" }), qualification: e.target.value } }))} placeholder="Ex. sage-femme diplômée d’État" /></label>
                         <label>Notes de revue (facultatif)<textarea rows={2} maxLength={2000} value={(reviewDetails[lesson.id] ?? { name: "", qualification: "", notes: "" }).notes} onChange={(e) => setReviewDetails((value) => ({ ...value, [lesson.id]: { ...(value[lesson.id] ?? { name: "", qualification: "", notes: "" }), notes: e.target.value } }))} placeholder="Points vérifiés, réserves, date de prochaine révision…" /></label>
                         <label><input type="checkbox" checked={!!reviewChecks[lesson.id]} onChange={(e) => setReviewChecks((value) => ({ ...value, [lesson.id]: e.target.checked }))} /> Je confirme que cette personne a réellement relu et validé le contenu</label>
                       </div>}
                      <button onClick={() => void publishLesson(lesson)} disabled={saving || ((lesson.sensitivity !== "GENERAL" || lesson.requiresExpertReview) && (!reviewChecks[lesson.id] || !(reviewDetails[lesson.id]?.name ?? "").trim() || !(reviewDetails[lesson.id]?.qualification ?? "").trim()))}>Publier</button>
                    </div>}
                  </div>
                </article>)}
              </div>
            </section>
          </>
        )}
        <p className="admin-disclaimer">Les contenus personnels ou sensibles ne doivent être publiés qu'après une véritable revue par une professionnelle qualifiée. La case de validation est une attestation éditoriale, pas une vérification automatique.</p>
      </section>
    </main>
  );
}
