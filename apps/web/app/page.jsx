import DropIcon from "../components/DropIcon";
import InkDemo from "../components/InkDemo";
import UsageStats from "../components/UsageStats";

const STEPS = [
  ["01", "En seco, no se ve", "Una capa blanca opaca esconde la ilustración y el mensaje."],
  [
    "02",
    "Con agua, se revela",
    "Un toque abre una mancha. Arrastra el dedo para descubrir más sin tocar los días.",
  ],
  [
    "03",
    "Al secarse, vuelve a taparse",
    "La mancha desaparece sola. En el calendario completo puedes cambiar la imagen y el mensaje de cada mes.",
  ],
];

// Lo que hace el calendario completo (/calendario), en una línea cada cosa.
const FEATURES = [
  ["Notas en cada día", "Con hora, categoría y color. Márcalas como hechas o muévelas a otro día."],
  ["Notas que se repiten", "Cumpleaños cada año, clases cada semana, recibos cada mes."],
  ["Agenda y buscador", "Lo que viene en los próximos 30 días, con cuenta atrás, y todas tus notas a mano."],
  ["Festivos de tu comunidad", "Calendario laboral oficial del BOE. Elige tu comunidad y ve solo los tuyos."],
  ["Google Calendar y Apple", "Exporta tu agenda en .ics o importa tus eventos sin duplicarlos."],
  ["En todos tus dispositivos", "Se sincroniza con un código, sin cuenta ni contraseña, y funciona sin conexión."],
  ["Imprime el mes", "La imagen, el calendario y la lista de notas en papel o en PDF."],
  ["A tu manera", "Modo oscuro, texto más grande, más contraste y menos movimiento."],
];

// /calendario es un HTML estático (rewrite en next.config.mjs): enlace normal, no <Link>.
const CALENDARIO = "/calendario";

const REDDERLABS = "https://redderlabs.com";
// Enlaces del bloque «Conectar» del footer de redderlabs.com (sin email ni clave PGP).
const CONNECT = [
  ["GitHub", "https://github.com/RedderLabs"],
  ["X", "https://x.com/redderlabs"],
  ["LinkedIn", "https://www.linkedin.com/in/julianrodriguezjimenez/"],
];

export default function Home() {
  return (
    <>
      <header className="frame top">
        <span className="brand">
          <DropIcon />
          Tinta Viva
        </span>
        <span className="topnote">Calendario de bolsillo · Edición digital</span>
        <a href="#como">Cómo funciona</a>
      </header>

      <main className="frame">
        <div className="hero">
          <div>
            <p className="kicker">Una tarjeta, una sorpresa</p>
            <h1>
              Una gota cambia <em>la imagen.</em>
            </h1>
            <p className="lead">
              Un calendario de bolsillo con tinta hidrocrómica simulada. Toca la ventana para
              descubrir la ilustración. Los días se leen siempre.
            </p>
            <div className="actions">
              <a className="cta" href={CALENDARIO}>
                Abrir el calendario completo <span aria-hidden="true">→</span>
              </a>
              <span className="meta">Sin instalación · Funciona en el navegador</span>
              <UsageStats />
            </div>
          </div>
          <InkDemo />
        </div>

        <section className="features" aria-labelledby="features-title">
          <p className="kicker">Además, una agenda</p>
          <h2 id="features-title">Todo lo que cabe en tu calendario</h2>
          <ul className="feature-list">
            {FEATURES.map(([title, text]) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
          <a className="features-cta" href={CALENDARIO}>
            Probarlo ahora <span aria-hidden="true">→</span>
          </a>
        </section>
      </main>

      <footer className="site-footer">
        <div className="frame">
          <section className="details" id="como" aria-labelledby="como-title">
            <h2 id="como-title">Cómo funciona la tinta</h2>
            <ol className="steps">
              {STEPS.map(([num, title, text]) => (
                <li key={num}>
                  <span className="stepnum">{num}</span>
                  <div>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
          <div className="end">
            <span className="brand">
              <DropIcon />
              Tinta Viva
            </span>
            <span className="credit">
              Prototipo digital de calendario hidrocrómico ·{" "}
              <a href={REDDERLABS} target="_blank" rel="noopener">
                RedderLabs
              </a>{" "}
              · <a href="/calendario/privacidad">Privacidad</a>
            </span>
            <nav className="connect" aria-label="Conectar con RedderLabs">
              <span className="connect-label">Conectar</span>
              {CONNECT.map(([label, href]) => (
                <a
                  key={label}
                  href={href}
                  {...(href.startsWith("http") ? { target: "_blank", rel: "noopener" } : {})}
                >
                  {label}
                </a>
              ))}
            </nav>
            <a href={CALENDARIO}>
              Abrir el calendario <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </footer>

      {/* Móvil y tablet: sin footer, solo un botón flotante con el icono del calendario. */}
      <a
        className="fab"
        href={CALENDARIO}
        aria-label="Abrir el calendario"
        title="Abrir el calendario"
      >
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect
            x="3.5"
            y="5"
            width="17"
            height="15.5"
            rx="2.5"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <path
            d="M3.5 10h17M8 3v4M16 3v4"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </a>
    </>
  );
}
