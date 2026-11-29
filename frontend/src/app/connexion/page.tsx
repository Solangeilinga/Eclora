"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";\nimport Image from "next/image";
import { ArrowRight, Flower2, LockKeyhole } from "lucide-react";
import { createBrowserClient } from "@supabase/ssr";

export default function ConnexionPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [confirmedMinimumAge, setConfirmedMinimumAge] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseKey) {
      setError("La connexion n'est pas encore configurée. Ajoute les clés publiques Supabase dans le fichier d'environnement du frontend.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createBrowserClient(supabaseUrl, supabaseKey);
      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { display_name: displayName.trim() || undefined },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (authError) throw authError;
        if (data.session) {
          router.push("/espace");
          router.refresh();
        } else {
          setMessage("Ton inscription est enregistrée. Consulte ta boîte mail pour confirmer ton adresse avant de te connecter.");
        }
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
        router.push("/espace");
        router.refresh();
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Une erreur est survenue. Réessaie dans un instant.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-shell">
      <header className="auth-header">
        <Link className="auth-brand auth-brand-lockup" href="/">\n          <Image src="/eclora-symbol.svg" alt="" width={44} height={44} priority />\n          <span>éclora<span>.</span></span>\n        </Link>
        <Link href="/" className="auth-back">Retour à l'accueil</Link>
      </header>
      <section className="auth-layout">
        <div className="auth-intro">
          <div className="auth-flower"><Flower2 size={31} strokeWidth={1.2} /></div>
          <p className="auth-eyebrow">UN ESPACE POUR TOI</p>
          <h1>Tu peux grandir<br />à <em>ton rythme.</em></h1>
          <p>Un endroit pour apprendre, te découvrir et avancer avec douceur, sans pression.</p>
          <div className="auth-privacy"><LockKeyhole size={15} /> Tes identifiants sont gérés de façon sécurisée par Supabase.</div>
        </div>
        <div className="auth-card">
          <div className="auth-tabs">
            <button type="button" className={mode === "signup" ? "selected" : ""} onClick={() => { setMode("signup"); setError(""); setMessage(""); }}>Créer un compte</button>
            <button type="button" className={mode === "login" ? "selected" : ""} onClick={() => { setMode("login"); setError(""); setMessage(""); }}>Me connecter</button>
          </div>
          <div className="auth-card-heading">
            <span>{mode === "signup" ? "BIENVENUE DANS ÉCLORA" : "HEUREUSE DE TE REVOIR"}</span>
            <h2>{mode === "signup" ? "Commençons doucement." : "Retrouvons ton espace."}</h2>
            <p>{mode === "signup" ? "Quelques informations pour créer ton accès." : "Connecte-toi pour retrouver ton espace personnel."}</p>
          </div>
          <form onSubmit={handleSubmit} className="auth-form">
            {mode === "signup" && <label>Comment souhaites-tu être appelée ?<input value={displayName} onChange={(event) => setDisplayName(event.target.value)} autoComplete="nickname" placeholder="Ton prénom ou pseudo" maxLength={40} /></label>}
            <label>Adresse e-mail<input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="toi@exemple.com" /></label>
            <label>Mot de passe<input type="password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === "signup" ? "new-password" : "current-password"} placeholder="8 caractères minimum" /></label>
            {mode === "signup" && <label className="auth-age-confirm"><input type="checkbox" required checked={confirmedMinimumAge} onChange={(event) => setConfirmedMinimumAge(event.target.checked)} /><span>Je confirme avoir au moins 13 ans.</span></label>}
            {error && <p className="auth-error" role="alert">{error}</p>}
            {message && <p className="auth-message" role="status">{message}</p>}
            <button className="auth-submit" type="submit" disabled={loading}>{loading ? "Un instant..." : mode === "signup" ? "Créer mon compte" : "Me connecter"} <ArrowRight size={16} /></button>
          </form>
          <p className="auth-smallprint">Éclora est actuellement en phase de test. Après connexion, une tranche d’âge te sera demandée afin d’adapter les contenus et les quiz à ton étape de vie. Toutes les fonctionnalités, y compris le journal personnel, restent accessibles à toutes. Cette tranche d’âge est déclarative. Les conditions d’utilisation et la politique de confidentialité devront être publiées avant l’ouverture au public.</p>
        </div>
      </section>
      <footer className="auth-footer">éclora<span>.</span> · Apprendre, se connaître, grandir.</footer>
    </main>
  );
}
