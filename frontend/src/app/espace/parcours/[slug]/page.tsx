"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, Check, Clock3, Flower2, Sparkles } from "lucide-react";
import { apiRequest } from "@/lib/api";
import "../../contenu.css";

type MemberProgress = { completedAt: string | null; lesson: { id: string; slug: string } };

type JourneyDetail = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  objective: string | null;
  estimatedDays: number | null;
  universe: { slug: string; title: string };
  lessons: { position: number; lesson: { id: string; slug: string; title: string; summary: string; contentType: string; estimatedMinutes: number | null } }[];
};

export default function JourneyDetailPage() {
  const params = useParams<{ slug: string }>();
  const [journey, setJourney] = useState<JourneyDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [completedLessonIds, setCompletedLessonIds] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    apiRequest<JourneyDetail>("/journeys/" + encodeURIComponent(params.slug))
      .then(async (data) => {
        if (!active) return;
        setJourney(data);
        const progress = await apiRequest<MemberProgress[]>("/me/progress");
        if (active) setCompletedLessonIds(progress.filter((item) => item.completedAt).map((item) => item.lesson.id));
      })
      .catch((caught) => { if (active) setError(caught instanceof Error ? caught.message : "Parcours indisponible."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [params.slug]);

  return (
    <main className="content-page-shell">
      <header className="content-page-header"><Link href="/espace" className="content-brand">éclora<span>.</span></Link><Link href="/espace" className="content-back"><ArrowLeft size={15} /> Mon espace</Link></header>
      <section className="content-page-main">
        {loading && <p className="content-state">Chargement de ton parcours...</p>}
        {error && <div className="content-error">{error}<p>Vérifie que le parcours est publié et que le serveur est configuré.</p></div>}
        {journey && <>
          <p className="content-eyebrow">{journey.universe.title.toUpperCase()} · PARCOURS GUIDÉ</p>
          <div className="content-hero-flower"><Flower2 size={28} /></div>
          <h1>{journey.title}</h1>
          <p className="content-lead">{journey.summary}</p>
          {journey.objective && <div className="content-objective"><Sparkles size={18} /><p>{journey.objective}</p></div>}
          <div className="content-meta"><span><BookOpen size={15} /> {journey.lessons.length} étapes</span>{journey.estimatedDays && <span><Clock3 size={15} /> Environ {journey.estimatedDays} jours</span>}</div>
          <div className="content-lesson-list">
            {journey.lessons.map(({ position, lesson }) => <Link href={"/espace/lecons/" + lesson.slug} className="content-lesson-row" key={lesson.id}>
              <span className="content-step">{String(position).padStart(2, "0")}</span>
              <span className="content-lesson-copy"><strong>{lesson.title}</strong><small>{lesson.summary}</small></span>
              <span className="content-lesson-duration">{lesson.estimatedMinutes ? lesson.estimatedMinutes + " min" : lesson.contentType.toLowerCase()}</span>
              {completedLessonIds.includes(lesson.id) ? <Check size={17} className="content-completed-icon" /> : <ArrowRight size={17} />}
            </Link>)}
          </div>
          {journey.lessons.length === 0 && <p className="content-state">Les leçons de ce parcours seront bientôt disponibles.</p>}
        </>}
      </section>
    </main>
  );
}
