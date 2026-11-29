"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Check, Clock3, LockKeyhole } from "lucide-react";
import { apiRequest } from "@/lib/api";
import "../../contenu.css";

type MemberProgress = { completedAt: string | null; lesson: { id: string } };
type LessonQuiz = { id: string; title: string; questions: { id: string; prompt: string; options: { id: string; label: string }[] }[] };
type QuizFeedback = { isCorrect: boolean; feedback: string | null };

type LessonDetail = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  contentMarkdown: string | null;
  contentType: string;
  estimatedMinutes: number | null;
  assets: { id: string; mediaType: string; publicId: string; format: string | null; altText: string | null; caption: string | null; url: string | null }[];
};

function MarkdownText({ value }: { value: string }) {
  const blocks = value.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
  return <div className="lesson-markdown">{blocks.map((block, index) => {
    if (block.startsWith("### ")) return <h3 key={index}>{block.slice(4)}</h3>;
    if (block.startsWith("## ")) return <h2 key={index}>{block.slice(3)}</h2>;
    if (block.startsWith("# ")) return <h2 key={index}>{block.slice(2)}</h2>;
    if (block.startsWith("- ")) return <ul key={index}>{block.split("\n").map((line, lineIndex) => <li key={lineIndex}>{line.replace(/^- /, "")}</li>)}</ul>;
    return <p key={index}>{block.split("\n").map((line, lineIndex) => <span key={lineIndex}>{line}{lineIndex < block.split("\n").length - 1 && <br />}</span>)}</p>;
  })}</div>;
}

export default function LessonDetailPage() {
  const params = useParams<{ slug: string }>();
  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [completed, setCompleted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [quiz, setQuiz] = useState<LessonQuiz | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [quizFeedback, setQuizFeedback] = useState<Record<string, QuizFeedback>>({});
  const [quizSubmitting, setQuizSubmitting] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiRequest<LessonDetail>("/lessons/" + encodeURIComponent(params.slug))
      .then(async (data) => {
        if (!active) return;
        setLesson(data);
        const quizData = await apiRequest<LessonQuiz>("/lessons/" + encodeURIComponent(params.slug) + "/quiz").catch(() => null);
        if (active && quizData) setQuiz(quizData);
        await apiRequest("/me");
        const progress = await apiRequest<MemberProgress[]>("/me/progress");
        if (active && progress.some((item) => item.lesson.id === data.id && item.completedAt)) setCompleted(true);
        await apiRequest("/progress/lessons/" + data.id + "/start", { method: "POST" });
      })
      .catch((caught) => { if (active) setError(caught instanceof Error ? caught.message : "Leçon indisponible."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [params.slug]);

  async function submitQuizAnswer(questionId: string) {
    if (!lesson || !quizAnswers[questionId]) return;
    setQuizSubmitting(questionId);
    try {
      const result = await apiRequest<QuizFeedback>("/lessons/" + encodeURIComponent(lesson.slug) + "/quiz/answer", {
        method: "POST",
        body: JSON.stringify({ questionId, optionId: quizAnswers[questionId] }),
      });
      setQuizFeedback((value) => ({ ...value, [questionId]: result }));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Impossible de vérifier cette réponse.");
    } finally {
      setQuizSubmitting(null);
    }
  }

  async function markComplete() {
    if (!lesson) return;
    setSaving(true);
    try {
      await apiRequest("/progress/lessons/" + lesson.id + "/complete", { method: "POST" });
      setCompleted(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Impossible d'enregistrer ta progression.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="content-page-shell">
      <header className="content-page-header"><Link href="/espace" className="content-brand">éclora<span>.</span></Link><Link href="/espace" className="content-back"><ArrowLeft size={15} /> Mon espace</Link></header>
      <section className="content-page-main lesson-main">
        {loading && <p className="content-state">Chargement de la leçon...</p>}
        {error && <div className="content-error">{error}<p>Ce contenu est peut-être encore en brouillon ou réservé à une expérience qui n'est pas encore activée.</p></div>}
        {lesson && <>
          <p className="content-eyebrow">PRENDRE LE TEMPS DE COMPRENDRE</p>
          <h1>{lesson.title}</h1>
          <p className="content-lead">{lesson.summary}</p>
          <div className="content-meta"><span><Clock3 size={15} /> {lesson.estimatedMinutes ? lesson.estimatedMinutes + " min" : "À ton rythme"}</span><span><LockKeyhole size={15} /> Ton espace personnel</span></div>
          {lesson.contentMarkdown ? <MarkdownText value={lesson.contentMarkdown} /> : <p className="content-state">Le contenu détaillé de cette leçon sera ajouté prochainement.</p>}
          {lesson.assets.length > 0 && <div className="content-assets"><p className="content-eyebrow">RESSOURCES ASSOCIÉES</p>{lesson.assets.map((asset) => <div key={asset.id} className="content-asset-row">
            <div className="content-asset-description"><strong>{asset.mediaType}</strong><span>{asset.caption || asset.altText || "Média associé"}</span></div>
            {asset.url && asset.mediaType === "IMAGE" && <img src={asset.url} alt={asset.altText || asset.caption || lesson.title} loading="lazy" />}
            {asset.url && asset.mediaType === "VIDEO" && <video src={asset.url} controls preload="metadata" />}
            {asset.url && asset.mediaType === "AUDIO" && <audio src={asset.url} controls preload="metadata" />}
          </div>)}</div>}
          {quiz && <section className="lesson-quiz">
            <p className="content-eyebrow">POUR ALLER UN PEU PLUS LOIN</p>
            <h2>{quiz.title}</h2>
            {quiz.questions.map((question, index) => <article className="lesson-quiz-question" key={question.id}>
              <h3>{index + 1}. {question.prompt}</h3>
              <div className="lesson-quiz-options">
                {question.options.map((option) => <label className={quizAnswers[question.id] === option.id ? "selected" : ""} key={option.id}>
                  <input type="radio" name={question.id} value={option.id} checked={quizAnswers[question.id] === option.id} disabled={!!quizFeedback[question.id]} onChange={() => setQuizAnswers((value) => ({ ...value, [question.id]: option.id }))} />
                  <span>{option.label}</span>
                </label>)}
              </div>
              {!quizFeedback[question.id] && <button className="lesson-quiz-submit" disabled={!quizAnswers[question.id] || quizSubmitting === question.id} onClick={() => void submitQuizAnswer(question.id)}>{quizSubmitting === question.id ? "Vérification..." : "Valider ma réponse"}</button>}
              {quizFeedback[question.id] && <p className={quizFeedback[question.id].isCorrect ? "quiz-feedback correct" : "quiz-feedback"}>{quizFeedback[question.id].isCorrect ? "Bonne réponse !" : "Ce n’est pas la bonne réponse."} {quizFeedback[question.id].feedback}</p>}
            </article>)}
          </section>}
          <div className="lesson-complete">
            <div><strong>Tu as terminé cette étape ?</strong><p>Tu peux l'indiquer pour suivre ton avancée.</p></div>
            <button onClick={() => void markComplete()} disabled={saving || completed}>{completed ? <><Check size={16} /> Étape terminée</> : saving ? "Enregistrement..." : "Marquer comme terminée"}</button>
          </div>
        </>}
      </section>
    </main>
  );
}
