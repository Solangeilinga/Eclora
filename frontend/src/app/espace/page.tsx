"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import {
  ArrowRight, Bell, BookOpen, CalendarDays, Check, ChevronRight,
  CircleHelp, Compass, Flower2, Heart, Home, LockKeyhole, Menu,
  MoreHorizontal, Play, Plus, Search, Settings, Sparkles, Sprout,
  X, Bookmark, Clock3, Flame, PenLine, UserRound, Video, LogOut, Download, Trash2,
} from "lucide-react";
import "./espace.css";
import { apiRequest } from "@/lib/api";

type Section = "home" | "explore" | "journeys" | "journal" | "profile";
type UniverseRecord = { id: string; slug: string; title: string; description: string; journeys: { id: string }[] };
type AgeBand = "TEEN_13_15" | "TEEN_16_17" | "ADULT_18_PLUS";
type MemberProfile = { id: string; displayName: string | null; ageBand: AgeBand | null; ageBandCorrectionUsedAt: string | null; createdAt: string };
type JournalEntry = { id: string; content: string; createdAt: string; updatedAt: string };
type JourneyRecord = { id: string; slug: string; title: string; summary: string; estimatedDays: number | null; universe: { slug: string; title: string }; _count: { lessons: number } };

const navItems: { id: Section; label: string; icon: typeof Home }[] = [
  { id: "home", label: "Accueil", icon: Home },
  { id: "explore", label: "Explorer", icon: Compass },
  { id: "journeys", label: "Mes parcours", icon: BookOpen },
  { id: "journal", label: "Mon journal", icon: PenLine },
  { id: "profile", label: "Mon espace", icon: UserRound },
];

const journeys = [
  { slug: "apprendre-a-poser-mes-limites", title: "Apprendre à poser mes limites", category: "MES RELATIONS", duration: "7 jours", lessons: "5 étapes", progress: 40, tone: "plum", icon: Heart },
  { slug: "faire-grandir-ma-confiance", title: "Faire grandir ma confiance", category: "MA CONFIANCE", duration: "10 jours", lessons: "6 étapes", progress: 0, tone: "peach", icon: Sparkles },
  { slug: "mieux-comprendre-mon-cycle", title: "Mieux comprendre mon cycle", category: "MON CORPS, MOI", duration: "5 jours", lessons: "4 étapes", progress: 0, tone: "sage", icon: Sprout },
];

const topics = [
  { title: "Mon corps, moi", subtitle: "Comprendre et prendre soin de soi", tone: "topic-rose", icon: Flower2, count: "12 ressources" },
  { title: "Ma confiance", subtitle: "Reconnaître sa valeur et s'affirmer", tone: "topic-peach", icon: Sparkles, count: "9 ressources" },
  { title: "Mes relations", subtitle: "Respect, limites et communication", tone: "topic-sage", icon: Heart, count: "8 ressources" },
  { title: "Mon intimité", subtitle: "Protéger sa vie privée et sa sécurité", tone: "topic-lilac", icon: LockKeyhole, count: "7 ressources" },
];

export default function EspacePage() {
  const router = useRouter();
  const [active, setActive] = useState<Section>("home");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [search, setSearch] = useState("");
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(false);
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);
  const [journalLoading, setJournalLoading] = useState(true);
  const [journalSaving, setJournalSaving] = useState(false);
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);
  const [notice, setNotice] = useState("");
  const [displayName, setDisplayName] = useState("toi");
  const [memberAgeBand, setMemberAgeBand] = useState<AgeBand | null>(null);
  const [ageBandLoading, setAgeBandLoading] = useState(true);
  const [ageBandSaving, setAgeBandSaving] = useState(false);
  const [ageBandEditorOpen, setAgeBandEditorOpen] = useState(false);
  const [ageBandCorrectionUsed, setAgeBandCorrectionUsed] = useState(false);
  const [profileDraft, setProfileDraft] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [catalogueTopics, setCatalogueTopics] = useState(topics);
  const [journeyCards, setJourneyCards] = useState<typeof journeys>([]);

  useEffect(() => {
    let isCurrent = true;

    apiRequest<UniverseRecord[]>("/universes")
      .then((universes) => {
        if (!isCurrent || universes.length === 0) return;
        setCatalogueTopics(
          universes.map((universe, index) => {
            const visual = topics[index % topics.length];
            return {
              title: universe.title,
              subtitle: universe.description,
              tone: visual.tone,
              icon: visual.icon,
              count: String(universe.journeys.length) + " parcours",
            };
          }),
        );
      })
      .catch(() => {
        // Keep the clearly labelled preview catalogue when the API is not configured.
      });

    apiRequest<JourneyRecord[]>("/journeys")
      .then((items) => {
        if (!isCurrent) return;
        setJourneyCards(
          items.map((item, index) => {
            const visual = journeys[index % journeys.length];
            return {
              slug: item.slug,
              title: item.title,
              category: item.universe.title.toUpperCase(),
              duration: item.estimatedDays ? String(item.estimatedDays) + " jours" : "À ton rythme",
              lessons: String(item._count.lessons) + " étapes",
              progress: 0,
              tone: visual.tone,
              icon: visual.icon,
            };
          }),
        );
      })
      .catch(() => {
        // Keep preview journeys until the API and database are configured.
      });

    apiRequest<MemberProfile>("/me")
      .then((profile) => {
        if (!isCurrent) return;
        setMemberAgeBand(profile.ageBand);
        setAgeBandCorrectionUsed(Boolean(profile.ageBandCorrectionUsedAt));
        if (profile.displayName) { setDisplayName(profile.displayName); setProfileDraft(profile.displayName); }
      })
      .catch(() => {
        // The profile cannot be loaded until the API and database are configured.
      })
      .finally(() => { if (isCurrent) setAgeBandLoading(false); });

    apiRequest<JournalEntry[]>("/me/journal")
      .then((entries) => { if (isCurrent) setJournalEntries(entries); })
      .catch((error) => { if (isCurrent && error instanceof Error) setNotice(error.message); })
      .finally(() => { if (isCurrent) setJournalLoading(false); });

    return () => {
      isCurrent = false;
    };
  }, []);

  const filteredTopics = useMemo(
    () => catalogueTopics.filter((topic) => (topic.title + " " + topic.subtitle).toLowerCase().includes(search.toLowerCase())),
    [catalogueTopics, search],
  );

  async function saveJournalEntry() {
    if (!note.trim()) return;
    setJournalSaving(true);
    setNotice("");
    try {
      if (selectedEntryId) {
        await apiRequest("/me/journal/" + selectedEntryId, { method: "PATCH", body: JSON.stringify({ content: note }) });
      } else {
        const created = await apiRequest<{ id: string }>("/me/journal", { method: "POST", body: JSON.stringify({ content: note }) });
        setSelectedEntryId(created.id);
      }
      const entries = await apiRequest<JournalEntry[]>("/me/journal");
      setJournalEntries(entries);
      setSaved(true);
      setNotice("Ta note a été enregistrée dans ton journal chiffré.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Impossible d'enregistrer cette note.");
    } finally {
      setJournalSaving(false);
    }
  }

  async function deleteJournalEntry(entryId: string) {
    if (!window.confirm("Supprimer définitivement cette note ?")) return;
    try {
      await apiRequest("/me/journal/" + entryId, { method: "DELETE" });
      setJournalEntries((entries) => entries.filter((entry) => entry.id !== entryId));
      if (selectedEntryId === entryId) { setSelectedEntryId(null); setNote(""); setSaved(false); }
      setNotice("La note a été supprimée.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Impossible de supprimer cette note.");
    }
  }

  function openJournalEntry(entry: JournalEntry) {
    setSelectedEntryId(entry.id);
    setNote(entry.content);
    setSaved(false);
  }

  function startNewJournalEntry() {
    setSelectedEntryId(null);
    setNote("");
    setSaved(false);
  }

  async function exportMyData() {
    try {
      const data = await apiRequest("/me/export");
      const file = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = "eclora-mes-donnees.json";
      link.click();
      URL.revokeObjectURL(url);
      setNotice("Ton export de données a été préparé.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Impossible d'exporter tes données.");
    }
  }

  async function deleteMyAccount() {
    const confirmation = window.prompt("Pour confirmer la suppression définitive, écris SUPPRIMER.");
    if (confirmation !== "SUPPRIMER") return;
    try {
      await apiRequest("/me/account", { method: "DELETE" });
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (url && key) {
        const supabase = createBrowserClient(url, key);
        await supabase.auth.signOut({ scope: "local" });
      }
      window.location.href = "/";
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "La suppression du compte n'a pas abouti.");
    }
  }

  async function saveAgeBand(value: AgeBand) {
    if (memberAgeBand && value !== memberAgeBand && !window.confirm("Tu peux corriger ta tranche d’âge une seule fois. Cette modification adaptera les contenus visibles dans ton espace. Confirmer ?")) return;
    setAgeBandSaving(true);
    setNotice("");
    try {
      await apiRequest<MemberProfile>("/me", { method: "PATCH", body: JSON.stringify({ ageBand: value }) });
      setMemberAgeBand(value);
      setAgeBandEditorOpen(false);
      window.location.reload();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Impossible d’enregistrer ta tranche d’âge.");
    } finally { setAgeBandSaving(false); }
  }

  async function saveProfile() {
    setProfileSaving(true);
    try {
      const profile = await apiRequest<MemberProfile>("/me", {
        method: "PATCH",
        body: JSON.stringify({ displayName: profileDraft }),
      });
      const nextName = profile.displayName || "toi";
      setDisplayName(nextName);
      setProfileDraft(nextName);
      setNotice("Ton nom affiché a été mis à jour.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Impossible de mettre à jour ton profil.");
    } finally {
      setProfileSaving(false);
    }
  }

  function selectSection(section: Section) {
    setActive(section);
    setMobileMenu(false);
    setNotice("");
  }

  return (
    <main className="member-shell">
      <aside className={`member-sidebar ${mobileMenu ? "is-open" : ""}`}>
        <div className="member-brand-row">
          <a href="/" className="member-brand">éclora<span>.</span></a>
          <button className="icon-button close-menu" onClick={() => setMobileMenu(false)} aria-label="Fermer le menu"><X size={19} /></button>
        </div>
        <div className="sidebar-label">TON ESPACE</div>
        <nav className="member-nav" aria-label="Navigation de l'espace membre">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button key={id} className={`member-nav-item ${active === id ? "active" : ""}`} onClick={() => selectSection(id)}>
              <Icon size={18} strokeWidth={1.7} /><span>{label}</span>
              {id === "journeys" && <span className="nav-count">1</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-flower"><Flower2 size={24} strokeWidth={1.3} /></div>
          <p>Chaque petit pas<br /><em>compte.</em></p>
          <span>Avance à ton rythme.</span>
        </div>
        <div className="sidebar-footer"><LockKeyhole size={13} /> Un espace personnel et privé</div>
      </aside>

      {mobileMenu && <button className="menu-backdrop" onClick={() => setMobileMenu(false)} aria-label="Fermer le menu" />}

      <section className="member-main">
        <header className="member-topbar">
          <button className="icon-button mobile-menu-button" onClick={() => setMobileMenu(true)} aria-label="Ouvrir le menu"><Menu size={21} /></button>
          <div className="breadcrumb">MON ESPACE <span>/</span> {navItems.find((item) => item.id === active)?.label.toUpperCase()}</div>
          <div className="topbar-actions">
            <span className="preview-chip">APERÇU</span>
            <button className="icon-button notification-button" onClick={() => setNotice("Tu es à jour : aucune nouvelle notification.")} aria-label="Notifications"><Bell size={18} /><i /></button>
            <button className="avatar-button" onClick={() => selectSection("profile")} aria-label="Ouvrir mon profil">S</button>
          </div>
        </header>

        {notice && <div className="member-notice"><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Fermer"><X size={15} /></button></div>}

        {active === "home" && (
          <div className="member-content">
            <div className="welcome-row">
              <div><p className="member-eyebrow">DIMANCHE · UN NOUVEAU DÉPART</p><h1>Bonjour, <em>{displayName}.</em></h1><p className="welcome-subtitle">Prends un instant. Tu peux avancer à ton propre rythme.</p></div>
              <div className="welcome-stamp"><Flower2 size={27} /><span>Fleurir<br />à sa façon</span></div>
            </div>

            <div className="daily-card">
              <div className="daily-copy">
                <span className="daily-tag"><Sparkles size={13} /> TON PETIT MOMENT</span>
                <h2>Et si tu prenais<br />un moment pour <em>toi ?</em></h2>
                <p>Une petite pause pour reconnaître ce dont tu as besoin aujourd'hui.</p>
                <button className="member-primary-button" onClick={() => selectSection("journal")}>Commencer mon moment <ArrowRight size={16} /></button>
              </div>
              <div className="daily-art">
                <div className="daily-art-circle" /><div className="daily-art-plant"><span /><i /><b /></div>
                <div className="daily-art-note">respire<br /><em>et écoute-toi</em></div>
                <span className="daily-art-star star-a">✳</span><span className="daily-art-star star-b">✳</span>
              </div>
            </div>

            <div className="member-section-title"><div><p className="member-eyebrow">REPRENDRE EN DOUCEUR</p><h2>Ton parcours en cours</h2></div><button className="subtle-link" onClick={() => selectSection("journeys")}>Voir tout <ArrowRight size={15} /></button></div>
            {journeyCards.length > 0 ? (
              <article className="continue-card">
                <div className="continue-icon"><BookOpen size={22} /></div>
                <div className="continue-info"><span className="mini-category">{journeyCards[0].category}</span><h3>{journeyCards[0].title}</h3><p>{journeyCards[0].lessons} · {journeyCards[0].duration}</p><div className="progress-track"><span style={{ width: "0%" }} /></div><small>À commencer</small></div>
                <button className="round-arrow" onClick={() => router.push("/espace/parcours/" + journeyCards[0].slug)} aria-label="Ouvrir le parcours"><ArrowRight size={19} /></button>
              </article>
            ) : (
              <article className="continue-card">
                <div className="continue-icon"><BookOpen size={22} /></div>
                <div className="continue-info"><span className="mini-category">BIENTÔT</span><h3>Tes parcours apparaîtront ici</h3><p>Les premiers parcours seront disponibles dès que leur contenu sera publié.</p></div>
              </article>
            )}

            <div className="member-section-title explore-heading"><div><p className="member-eyebrow">À EXPLORER</p><h2>Les univers qui t'accompagnent</h2></div><button className="subtle-link" onClick={() => selectSection("explore")}>Explorer <ArrowRight size={15} /></button></div>
            <div className="member-topic-grid">
              {catalogueTopics.map(({ title, subtitle, tone, icon: Icon, count }) => <button className={`member-topic-card ${tone}`} key={title} onClick={() => selectSection("explore")}><span className="topic-icon"><Icon size={20} /></span><span className="topic-title">{title}</span><span className="topic-subtitle">{subtitle}</span><span className="topic-count">{count} <ArrowRight size={13} /></span></button>)}
            </div>

            <div className="member-bottom-grid">
              <article className="mini-prompt"><div className="prompt-icon"><PenLine size={18} /></div><div><span className="mini-category">UNE QUESTION POUR TOI</span><h3>De quoi es-tu fière cette semaine ?</h3><p>Quelques mots suffisent. Tu peux les garder pour toi.</p><button onClick={() => selectSection("journal")}>Écrire dans mon journal <ArrowRight size={14} /></button></div></article>
              <article className="privacy-card"><LockKeyhole size={20} /><h3>Ton espace, tes règles.</h3><p>Ton journal est personnel. Tu gardes le contrôle sur ce que tu souhaites y écrire.</p><button onClick={() => selectSection("profile")}>Voir mes paramètres <ArrowRight size={14} /></button></article>
            </div>
          </div>
        )}

        {active === "explore" && (
          <div className="member-content inner-page">
            <p className="member-eyebrow">DÉCOUVRIR À TON RYTHME</p><h1>Qu'as-tu envie<br />de <em>comprendre ?</em></h1><p className="welcome-subtitle">Des ressources pour apprendre, réfléchir et trouver tes propres repères.</p>
            <label className="explore-search"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher un sujet..." /></label>
            <div className="member-topic-grid explore-topic-grid">{filteredTopics.map(({ title, subtitle, tone, icon: Icon, count }) => <button className={`member-topic-card ${tone}`} key={title} onClick={() => setNotice("Cette bibliothèque sera alimentée avec les premiers contenus Éclora.")}><span className="topic-icon"><Icon size={20} /></span><span className="topic-title">{title}</span><span className="topic-subtitle">{subtitle}</span><span className="topic-count">{count} <ArrowRight size={13} /></span></button>)}</div>
            {filteredTopics.length === 0 && <p className="empty-state">Aucun univers ne correspond à ta recherche. Essaie un autre mot.</p>}
            <div className="coming-content"><div className="coming-icon"><BookOpen size={23} /></div><div><span className="mini-category">BIENTÔT DANS ÉCLORA</span><h2>Des contenus qui font du bien, et surtout qui servent.</h2><p>Guides pratiques, mini-cours, vidéos et exercices conçus pour t'aider à avancer dans la vraie vie.</p></div><span className="coming-spark">✳</span></div>
          </div>
        )}

        {active === "journeys" && (
          <div className="member-content inner-page">
            <p className="member-eyebrow">APPRENDRE, UN PAS À LA FOIS</p><h1>Mes <em>parcours.</em></h1><p className="welcome-subtitle">Des chemins guidés pour explorer un sujet et mettre tes découvertes en pratique.</p>
            <div className="journey-list">{journeyCards.length === 0 ? <p className="empty-state">Aucun parcours n’est encore publié. Ils apparaîtront ici dès leur mise en ligne.</p> : journeyCards.map(({ slug, title, category, duration, lessons, progress, tone, icon: Icon }) => <article className={`journey-item ${tone}`} key={title}><div className="journey-item-icon"><Icon size={23} /></div><div className="journey-item-content"><span className="mini-category">{category}</span><h2>{title}</h2><div className="journey-meta"><span><Clock3 size={13} /> {duration}</span><span><BookOpen size={13} /> {lessons}</span></div><div className="progress-track"><span style={{ width: progress + "%" }} /></div><small>{progress ? progress + "% terminé" : "À commencer"}</small></div><button className="round-arrow" onClick={() => router.push("/espace/parcours/" + slug)} aria-label={`Ouvrir ${title}`}><ArrowRight size={19} /></button></article>)}</div>
            <div className="gentle-note"><Sparkles size={18} /><p>Tu n'as pas besoin de tout faire aujourd'hui. Choisis simplement ce qui te parle.</p></div>
          </div>
        )}

        {active === "journal" && (
          <div className="member-content inner-page journal-page">
            <p className="member-eyebrow">UN ESPACE RIEN QU'À TOI</p><h1>Mon <em>journal.</em></h1><p className="welcome-subtitle">Dépose tes pensées ici, sans jugement et sans obligation de tout expliquer.</p>
            <div className="journal-layout">
              <aside className="journal-entry-list">
                <div className="journal-entry-list-heading"><strong>Mes notes</strong><button type="button" onClick={startNewJournalEntry}>Nouvelle note</button></div>
                {journalLoading && <p>Chargement du journal...</p>}
                {!journalLoading && journalEntries.length === 0 && <p>Aucune note enregistrée pour le moment.</p>}
                {journalEntries.map((entry) => <div className={"journal-entry-item " + (selectedEntryId === entry.id ? "active" : "")} key={entry.id}><button type="button" onClick={() => openJournalEntry(entry)}><strong>{new Date(entry.updatedAt).toLocaleDateString("fr-FR")}</strong><span>Note personnelle</span></button><button type="button" className="journal-delete" onClick={() => void deleteJournalEntry(entry.id)} aria-label="Supprimer cette note">×</button></div>)}
              </aside>
              <div className="journal-prompt-card"><span className="daily-tag"><PenLine size={13} /> PETIT TEMPS DE RÉFLEXION</span><h2>Comment est-ce que je me sens, <em>vraiment ?</em></h2><p>Tu peux commencer par un mot, une phrase ou simplement ce qui te vient.</p><textarea value={note} onChange={(event) => { setNote(event.target.value); setSaved(false); }} placeholder="Aujourd'hui, j'ai envie de déposer..." rows={7} maxLength={10000} /><div className="journal-actions"><span><LockKeyhole size={13} /> Chiffré côté serveur : l’équipe technique peut techniquement déchiffrer tes notes. Évite les informations permettant de t’identifier.</span><button className="member-primary-button" disabled={!note.trim() || journalSaving} onClick={() => void saveJournalEntry()}>{journalSaving ? "Enregistrement..." : selectedEntryId ? "Mettre à jour" : "Enregistrer"} <Bookmark size={15} /></button></div>{saved && <p className="saved-message"><Check size={15} /> Note enregistrée.</p>}</div>
            </div>
            <div className="journal-reminder"><Flower2 size={23} /><p><strong>Un rappel :</strong> tu n'as pas besoin d'aller bien tout le temps. Ce que tu ressens mérite d'être accueilli.</p></div>
          </div>
        )}

        {active === "profile" && (
          <div className="member-content inner-page">
            <p className="member-eyebrow">TON ESPACE PERSONNEL</p><h1>Mon <em>espace.</em></h1><p className="welcome-subtitle">Quelques repères pour garder ton expérience comme tu l'aimes.</p>
            <div className="profile-card"><div className="profile-avatar">S</div><div><h2>Bonjour, {displayName}</h2><p>Membre Éclora · Compte connecté</p></div><span className="preview-chip">APERÇU</span></div>
            <div className="profile-editor">
              <label htmlFor="profile-display-name">Mon nom affiché</label>
              <div className="profile-editor-row">
                <input id="profile-display-name" value={profileDraft} onChange={(event) => setProfileDraft(event.target.value)} maxLength={40} placeholder="Ton prénom ou pseudo" />
                <button className="member-primary-button" onClick={saveProfile} disabled={profileSaving || profileDraft.trim() === displayName}>{profileSaving ? "Enregistrement..." : "Enregistrer"}</button>
              </div>
              <small>Tu peux utiliser un pseudo. Évite d'ajouter des informations personnelles inutiles.</small>
            </div>
            <section className="age-profile-setting">
              <div><span className="mini-category">TRANCHE D’ÂGE</span><strong>{memberAgeBand === "TEEN_13_15" ? "13 à 15 ans" : memberAgeBand === "TEEN_16_17" ? "16 à 17 ans" : "18 ans et plus"}</strong><p>Cette tranche sert à adapter les contenus proposés dans ton espace.</p></div>
              {ageBandCorrectionUsed ? <span className="age-correction-used">Correction déjà utilisée</span> : <button type="button" onClick={() => setAgeBandEditorOpen(true)}>Corriger ma tranche d’âge</button>}
            </section>
            <div className="settings-list"><button onClick={() => setNotice("Ton profil utilise un nom affiché ou un pseudo. Ton identifiant de connexion et ton mot de passe sont gérés séparément par Supabase.")}><UserRound size={18} /><span><strong>Informations du compte</strong><small>Nom affiché et connexion</small></span><ChevronRight size={17} /></button><button onClick={() => setNotice("Les notifications par e-mail ou rappels ne sont pas encore activés. Aucun rappel automatique n’est envoyé par Éclora pour le moment.")}><Bell size={18} /><span><strong>Notifications</strong><small>Les rappels ne sont pas encore activés</small></span><ChevronRight size={17} /></button><button onClick={() => setPrivacyOpen((open) => !open)} aria-expanded={privacyOpen}><LockKeyhole size={18} /><span><strong>Confidentialité</strong><small>Comprendre et contrôler tes données</small></span><ChevronRight size={17} /></button><button onClick={() => setNotice("Le centre d’aide sera publié avec les coordonnées officielles d’Éclora avant l’ouverture au public.")}><CircleHelp size={18} /><span><strong>Aide et informations</strong><small>Questions fréquentes et contact</small></span><ChevronRight size={17} /></button><button onClick={() => void exportMyData()}><Download size={18} /><span><strong>Télécharger mes données</strong><small>Obtenir une copie de tes informations Éclora</small></span><ChevronRight size={17} /></button><button className="danger-setting" onClick={() => void deleteMyAccount()}><Trash2 size={18} /><span><strong>Supprimer mon compte</strong><small>Supprimer ton compte et tes données Éclora</small></span><ChevronRight size={17} /></button><button onClick={async () => { const url = process.env.NEXT_PUBLIC_SUPABASE_URL; const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY; if (!url || !key) { setNotice("La connexion Supabase n'est pas configurée."); return; } const supabase = createBrowserClient(url, key); await supabase.auth.signOut(); router.push("/connexion"); router.refresh(); }}><LogOut size={18} /><span><strong>Me déconnecter</strong><small>Fermer ma session Éclora</small></span><ChevronRight size={17} /></button></div>
            {privacyOpen && <section className="privacy-panel" aria-label="Informations de confidentialité">
              <div className="privacy-panel-heading"><LockKeyhole size={19}/><h3>Ta confidentialité, en clair</h3></div>
              <ul>
                <li><strong>Connexion :</strong> ton mot de passe est géré par Supabase Auth ; il n’est pas enregistré dans la base de données Éclora.</li>
                <li><strong>Profil :</strong> Éclora conserve ton nom affiché et ta tranche d’âge déclarée. Ta date de naissance complète n’est pas demandée.</li>
                <li><strong>Progression :</strong> les leçons commencées et terminées sont associées à ton compte pour afficher ton avancement.</li>
                <li><strong>Journal :</strong> lorsqu’il est activé et configuré, le contenu est chiffré côté serveur. Ce n’est pas du chiffrement de bout en bout : l’équipe technique qui contrôle la clé pourrait techniquement le déchiffrer. Le journal doit rester désactivé tant que la revue de sécurité n’est pas terminée.</li>
                <li><strong>Contrôle :</strong> tu peux demander une copie de tes données ou supprimer ton compte depuis cette page. La suppression complète dépend de la configuration du service d’authentification.</li>
              </ul>
              <p>Éclora est encore en phase de préparation. N’inscris pas dans ton journal des mots de passe, coordonnées, informations permettant de te localiser ou détails qui pourraient te mettre en danger si quelqu’un accédait à ton appareil.</p>
            </section>}
            <div className="profile-footnote">Ton compte est géré par Supabase. Certaines fonctionnalités de cet espace sont encore en cours de construction et sont signalées comme aperçu.</div>
          </div>
        )}

        <footer className="member-footer"><span>éclora<span className="footer-dot">.</span></span><span>Apprendre · Se connaître · Grandir</span><span>Un espace pensé avec soin.</span></footer>
      </section>
      {ageBandEditorOpen && memberAgeBand && <div className="age-onboarding-backdrop" role="dialog" aria-modal="true" aria-labelledby="age-correction-title">
        <div className="age-onboarding-card">
          <button type="button" className="age-correction-close" onClick={() => setAgeBandEditorOpen(false)} aria-label="Fermer">×</button>
          <span className="member-eyebrow">MODIFIER MON PROFIL</span>
          <h1 id="age-correction-title">Corriger ma <em>tranche d’âge.</em></h1>
          <p>Tu peux effectuer cette correction une seule fois. Choisis la tranche qui te correspond aujourd’hui. Les contenus affichés seront adaptés après actualisation.</p>
          <div className="age-band-options">
            <button type="button" disabled={ageBandSaving} onClick={() => void saveAgeBand("TEEN_13_15")}><strong>13 à 15 ans</strong><span>Contenus adaptés aux adolescentes</span><ArrowRight size={17}/></button>
            <button type="button" disabled={ageBandSaving} onClick={() => void saveAgeBand("TEEN_16_17")}><strong>16 à 17 ans</strong><span>Contenus adaptés à cette période</span><ArrowRight size={17}/></button>
            <button type="button" disabled={ageBandSaving} onClick={() => void saveAgeBand("ADULT_18_PLUS")}><strong>18 ans et plus</strong><span>Contenus adaptés aux adultes</span><ArrowRight size={17}/></button>
          </div>
          <p className="age-onboarding-note"><LockKeyhole size={14}/> Cette information reste déclarative et ne constitue pas une vérification d’âge.</p>
          {ageBandSaving && <p role="status">Enregistrement...</p>}
        </div>
      </div>}
      {!ageBandLoading && !memberAgeBand && <div className="age-onboarding-backdrop" role="dialog" aria-modal="true" aria-labelledby="age-onboarding-title">
        <div className="age-onboarding-card">
          <span className="member-eyebrow">TON ESPACE, À TON RYTHME</span>
          <h1 id="age-onboarding-title">Pour t’accueillir <em>comme il faut.</em></h1>
          <p>Indique simplement ta tranche d’âge pour adapter les contenus. Nous ne demandons pas ta date de naissance.</p>
          <div className="age-band-options">
            <button type="button" disabled={ageBandSaving} onClick={() => void saveAgeBand("TEEN_13_15")}><strong>13 à 15 ans</strong><span>Un espace adapté aux adolescentes</span><ArrowRight size={17}/></button>
            <button type="button" disabled={ageBandSaving} onClick={() => void saveAgeBand("TEEN_16_17")}><strong>16 à 17 ans</strong><span>Des ressources adaptées à cette période</span><ArrowRight size={17}/></button>
            <button type="button" disabled={ageBandSaving} onClick={() => void saveAgeBand("ADULT_18_PLUS")}><strong>18 ans et plus</strong><span>Des ressources pour les jeunes femmes adultes</span><ArrowRight size={17}/></button>
          </div>
          <p className="age-onboarding-note"><LockKeyhole size={14}/> Cette information est déclarative. Éclora n’accepte pas les inscriptions des moins de 13 ans. Une vérification d’âge adaptée devra être étudiée avant l’ouverture au public.</p>
          {ageBandSaving && <p role="status">Enregistrement...</p>}
        </div>
      </div>}
    </main>
  );
}
