"use client";

import { FormEvent, useEffect, useState } from "react";
import { ArrowLeft, BookOpen, Check, FilePlus2, ImagePlus, Layers3, LoaderCircle, LogOut, Plus, RefreshCw, UploadCloud } from "lucide-react";
import Link from "next/link";
import { createBrowserClient } from "@supabase/ssr";
import { apiRequest } from "@/lib/api";
import "./administration.css";

type Universe = { id: string; slug: string; title: string; description: string; isPublished?: boolean };
type Journey = { id: string; slug: string; title: string; summary: string; status: string; universe: { id: string; title: string }; lessons: { lessonId: string; position: number }[] };
type Lesson = { id: string; slug: string; title: string; summary: string; status: string; sensitivity: string; contentType: string; universe: { id: string; title: string } };
type UploadSignature = { cloudName: string; apiKey: string; timestamp: number; folder: string; resourceType: string; signature: string };

export default function AdministrationPage() {
  const [universes, setUniverses] = useState<Universe[]>([]);
  const [journeys, setJourneys] = useState<Journey[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [reviewChecks, setReviewChecks] = useState<Record<string, boolean>>({});
  const [journeyLessonSelections, setJourneyLessonSelections] = useState<Record<string, string[]>>({});
  const [universeForm, setUniverseForm] = useState({ title: "", slug: "", description: "" });
  const [journeyForm, setJourneyForm] = useState({ title: "", slug: "", summary: "", universeId: "", estimatedDays: "7" });
  const [lessonForm, setLessonForm] = useState({ title: "", slug: "", summary: "", universeId: "", contentType: "ARTICLE", sensitivity: "GENERAL", contentMarkdown: "" });

  async function refresh() {
    setError("");
    try {
      const [nextUniverses, nextJourneys, nextLessons] = await Promise.all([
        apiRequest<Universe[]>("/admin/universes"),
        apiRequest<Journey[]>("/admin/journeys"),
        apiRequest<Lesson[]>("/admin/lessons"),
      ]);
      setUniverses(nextUniverses);
      setJourneys(nextJourneys);
      setLessons(nextLessons);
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

  async function publishLesson(lesson: Lesson) {
    const needsReview = lesson.sensitivity !== "GENERAL";
    if (needsReview && !reviewChecks[lesson.id]) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await apiRequest("/admin/lessons/" + lesson.id, {
        method: "PATCH",
        body: JSON.stringify({
          status: "PUBLISHED",
          ...(needsReview ? { reviewedAt: new Date().toISOString() } : {}),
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
                <div className="admin-panel-title"><FilePlus2 size={18} /><div><h2>Créer une leçon</h2><p>Un article, un exercice, une vidéo ou un audio. Les nouvelles leçons sont enregistrées en brouillon.</p></div></div>
                <form onSubmit={(event) => void submitForm(event, "/admin/lessons", { ...lessonForm, universeId: lessonForm.universeId }, () => setLessonForm((value) => ({ ...value, title: "", slug: "", summary: "", contentMarkdown: "" })))}>
                  <div className="admin-form-columns">
                    <label>Univers<select required value={lessonForm.universeId} onChange={(e) => setLessonForm({ ...lessonForm, universeId: e.target.value })}><option value="">Choisir un univers</option>{universes.map((u) => <option key={u.id} value={u.id}>{u.title}</option>)}</select></label>
                    <label>Type<select value={lessonForm.contentType} onChange={(e) => setLessonForm({ ...lessonForm, contentType: e.target.value })}><option value="ARTICLE">Article</option><option value="VIDEO">Vidéo</option><option value="AUDIO">Audio</option><option value="EXERCISE">Exercice</option></select></label>
                    <label>Sensibilité<select value={lessonForm.sensitivity} onChange={(e) => setLessonForm({ ...lessonForm, sensitivity: e.target.value })}><option value="GENERAL">Général</option><option value="PERSONAL">Personnel</option><option value="SENSITIVE">Sensible</option></select></label>
                    <label>Titre<input required maxLength={140} value={lessonForm.title} onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })} /></label>
                    <label>Identifiant URL<input required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={lessonForm.slug} onChange={(e) => setLessonForm({ ...lessonForm, slug: e.target.value })} placeholder="titre-de-la-lecon" /></label>
                    <label className="admin-full">Résumé<textarea required maxLength={600} rows={2} value={lessonForm.summary} onChange={(e) => setLessonForm({ ...lessonForm, summary: e.target.value })} /></label>
                  </div>
                  <label>Contenu (Markdown)<textarea rows={8} value={lessonForm.contentMarkdown} onChange={(e) => setLessonForm({ ...lessonForm, contentMarkdown: e.target.value })} placeholder="Rédige ici le contenu de la leçon..." /></label>
                  <button className="admin-submit" disabled={saving || !universes.length}><Plus size={15} /> Créer le brouillon</button>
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

            <section className="admin-panel admin-list-panel">
              <div className="admin-panel-title"><BookOpen size={18} /><div><h2>Bibliothèque des leçons</h2><p>Ajoute les médias et publie uniquement les contenus validés.</p></div></div>
              {lessons.length === 0 && <p className="admin-empty">Aucune leçon pour le moment. Crée ton premier brouillon ci-dessus.</p>}
              <div className="admin-lesson-list">
                {lessons.map((lesson) => <article className="admin-lesson" key={lesson.id}>
                  <div className="admin-lesson-info"><span>{lesson.universe.title} · {lesson.contentType} · {lesson.sensitivity}</span><h3>{lesson.title}</h3><p>{lesson.summary}</p><small>Statut : {lesson.status}</small></div>
                  <div className="admin-lesson-actions">
                    <label className="admin-upload"><UploadCloud size={15} /> Image<input type="file" accept="image/*" disabled={saving} onChange={(e) => void uploadMedia(e.target.files?.[0], lesson, "image")} /></label>
                    <label className="admin-upload"><UploadCloud size={15} /> Vidéo<input type="file" accept="video/*" disabled={saving} onChange={(e) => void uploadMedia(e.target.files?.[0], lesson, "video")} /></label>
                    <label className="admin-upload"><UploadCloud size={15} /> Audio<input type="file" accept="audio/*" disabled={saving} onChange={(e) => void uploadMedia(e.target.files?.[0], lesson, "audio")} /></label>
                    {lesson.status !== "PUBLISHED" && <div className="admin-publish">
                      {lesson.sensitivity !== "GENERAL" && <label><input type="checkbox" checked={!!reviewChecks[lesson.id]} onChange={(e) => setReviewChecks((value) => ({ ...value, [lesson.id]: e.target.checked }))} /> La revue professionnelle a été effectuée</label>}
                      <button onClick={() => void publishLesson(lesson)} disabled={saving || (lesson.sensitivity !== "GENERAL" && !reviewChecks[lesson.id])}>Publier</button>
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
