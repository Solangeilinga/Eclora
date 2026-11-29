import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Heart,
  Leaf,
  LockKeyhole,
  Sparkles,
} from "lucide-react";

const themes = [
  {
    number: "01",
    title: "Mon corps, moi",
    description: "Mieux comprendre son corps et prendre soin de soi, sans tabou ni jugement.",
    icon: Heart,
    tone: "rose",
  },
  {
    number: "02",
    title: "Ma confiance",
    description: "Apprendre à reconnaître sa valeur et à prendre sa place.",
    icon: Sparkles,
    tone: "peach",
  },
  {
    number: "03",
    title: "Mes relations",
    description: "Construire des relations fondées sur le respect et des limites saines.",
    icon: Leaf,
    tone: "sage",
  },
  {
    number: "04",
    title: "Mon intimité",
    description: "Protéger sa vie privée, en ligne comme dans la vie quotidienne.",
    icon: LockKeyhole,
    tone: "lavender",
  },
];

export default function HomePage() {
  return (
    <main>
      <header className="site-header">
        <Link className="brand" href="/" aria-label="Éclora, accueil">
          éclora<span>.</span>
        </Link>
        <nav className="desktop-nav" aria-label="Navigation principale">
          <a href="#univers">Les univers</a>
          <a href="#approche">Notre approche</a>
          <a href="#commencer">Découvrir</a>
        </nav>
        <Link className="header-link" href="/connexion">
          Se connecter <ArrowRight size={16} />
        </Link>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow"><span /> UN ESPACE POUR GRANDIR À SON RYTHME</p>
          <h1>Devenir soi,<br /><em>en confiance.</em></h1>
          <p className="hero-description">
            Un espace doux et vivant pour mieux se connaître, comprendre ce que
            l’on traverse et avancer, un petit pas après l’autre.
          </p>
          <div className="hero-actions">
            <Link className="button button-dark" href="/connexion">
              Créer mon espace <ArrowRight size={17} />
            </Link>
            <a className="text-link" href="#approche">
              Découvrir notre approche <ArrowDown size={15} />
            </a>
          </div>
          <div className="hero-note">
            <span className="note-icon"><LockKeyhole size={15} /></span>
            Un espace pensé avec douceur, respect et confidentialité.
          </div>
        </div>

        <div className="hero-art" aria-label="Illustration abstraite de croissance et d'épanouissement">
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-sun" />
          <div className="art-petal petal-one" />
          <div className="art-petal petal-two" />
          <div className="art-petal petal-three" />
          <div className="art-stem" />
          <div className="art-leaf leaf-one" />
          <div className="art-leaf leaf-two" />
          <div className="art-caption caption-top">prendre le temps</div>
          <div className="art-caption caption-bottom">fleurir à sa façon</div>
          <div className="art-spark spark-one">✳</div>
          <div className="art-spark spark-two">✳</div>
        </div>
        <div className="hero-index">01 <span /> 04</div>
      </section>

      <section className="intro-strip" id="approche">
        <p>APPRENDRE <span>·</span> SE CONNAÎTRE <span>·</span> GRANDIR</p>
        <span className="intro-line" />
        <p className="intro-small">À ton rythme. À ta manière.</p>
      </section>

      <section className="univers-section" id="univers">
        <div className="section-heading">
          <div>
            <p className="eyebrow">LES UNIVERS ÉCLORA</p>
            <h2>Un peu plus proche<br />de <em>toi-même.</em></h2>
          </div>
          <p className="section-description">
            Des sujets essentiels, abordés simplement, avec des ressources
            concrètes pour t'aider à avancer.
          </p>
        </div>

        <div className="theme-grid">
          {themes.map((theme) => {
            const Icon = theme.icon;
            return (
              <article className={`theme-card ${theme.tone}`} key={theme.number}>
                <div className="theme-topline">
                  <span>{theme.number}</span>
                  <Icon size={21} strokeWidth={1.5} />
                </div>
                <div>
                  <h3>{theme.title}</h3>
                  <p>{theme.description}</p>
                </div>
                <span className="theme-arrow"><ArrowRight size={18} /></span>
              </article>
            );
          })}
        </div>
      </section>

      <section className="journey-section" id="commencer">
        <div className="journey-decoration"><BookOpen size={30} strokeWidth={1.2} /></div>
        <p className="eyebrow">TON CHEMIN COMMENCE ICI</p>
        <h2>Pas besoin d'avoir<br />tout compris pour <em>commencer.</em></h2>
        <p>Explore, découvre, essaie. Le plus important, c'est d'avancer à ton rythme.</p>
        <Link className="button button-light" href="/connexion">
          Créer mon espace <ArrowRight size={17} />
        </Link>
      </section>

      <footer className="site-footer">
        <Link className="brand brand-lockup" href="/">\n          <Image src="/eclora-symbol.svg" alt="" width={34} height={34} />\n          <span>éclora<span className="brand-dot">.</span></span>\n        </Link>
        <p>Un espace pour grandir en confiance.</p>
        <span>© {new Date().getFullYear()} Éclora</span>
      </footer>
    </main>
  );
}
