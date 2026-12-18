import Image from "next/image";
import DropIcon from "../components/DropIcon";
import InkDemo from "../components/InkDemo";
import UsageStats from "../components/UsageStats";

// /calendario es un HTML estático (rewrite en next.config.mjs): enlaces normales, no <Link>.
const CALENDARIO = "/calendario";
const REDDERLABS = "https://redderlabs.com";

const STEPS = [
  [
    "01",
    "En seco, no se ve",
    "Una capa de tinta opaca esconde la ilustración del mes y su mensaje.",
  ],
  [
    "02",
    "Con agua, se revela",
    "Un toque abre una mancha. Arrastra el dedo para descubrir más sin tocar los días.",
  ],
  [
    "03",
    "Al secarse, vuelve",
    "La mancha se cierra sola, rápido o lento, como tú elijas. Los días se leen siempre.",
  ],
];

// Lo que hace el calendario completo, agrupado. Solo lo que ya existe.
const GROUPS = [
  {
    id: "agenda",
    title: "Tu agenda",
    items: [
      [
        "Notas en cada día",
        "Con hora, categoría y color. Márcalas como hechas, muévelas de día o deshaz un borrado.",
      ],
      ["Notas que se repiten", "Cumpleaños cada año, clases cada semana, recibos cada mes."],
      [
        "Próximos días y buscador",
        "Lo que viene en los próximos 30 días, con cuenta atrás, y todas tus notas a mano.",
      ],
    ],
  },
  {
    id: "calendario",
    title: "Tu calendario",
    items: [
      [
        "Una imagen y un mensaje por mes",
        "Pon tus fotos y escribe lo que quieras que aparezca al mojarlas.",
      ],
      [
        "Festivos de tu comunidad",
        "Calendario laboral oficial del BOE. Elige tu comunidad y ve solo los tuyos.",
      ],
      ["Imprime el mes", "La imagen, el calendario y la lista de notas, en papel o en PDF."],
    ],
  },
  {
    id: "contigo",
    title: "Contigo",
    items: [
      ["En todos tus dispositivos", "Se sincroniza con un código. Sin correo, sin contraseña."],
      ["Sin conexión", "Funciona en el metro y en el avión; lo cambiado se sube al volver la red."],
      ["Google Calendar y Apple", "Exporta tu agenda en .ics o trae tus eventos sin duplicarlos."],
    ],
  },
];

const PRIVACY = [
  [
    "Sin correo ni contraseña",
    "Tus dispositivos se unen con un código. No pedimos nombre, correo ni teléfono.",
  ],
  ["Sin publicidad ni perfiles", "Nada de anuncios. Tus notas solo sirven para que las veas tú."],
  [
    "Tuyo para llevar o borrar",
    "Descarga una copia de todo o bórralo del servidor desde tu cuenta, cuando quieras.",
  ],
];

const INSTALL = [
  ["iPhone y iPad", "En Safari, toca Compartir y luego «Añadir a pantalla de inicio»."],
  ["Android", "En Chrome, abre el menú ⋮ y toca «Instalar aplicación»."],
  ["Ordenador", "En Chrome o Edge, pulsa el icono de instalar en la barra de direcciones."],
];

const CONNECT = [
  ["GitHub", "https://github.com/RedderLabs"],
  ["X", "https://x.com/redderlabs"],
  ["LinkedIn", "https://www.linkedin.com/in/julianrodriguezjimenez/"],
];

function Arrow() {
  return <span aria-hidden="true">→</span>;
}

export default function Home() {
  return (
    <>
      <a className="skip" href="#contenido">
        Saltar al contenido
      </a>
      <header className="top">
        <div className="frame topbar">
          <a className="brand" href="#contenido">
            <DropIcon />
            Tinta Viva
          </a>
          <nav className="topnav" aria-label="Secciones">
            <a href="#tinta">La tinta</a>
            <a href="#funciones">Qué incluye</a>
            <a href="#privacidad">Privacidad</a>
            <a href="#instalar">Instalar</a>
          </nav>
          <a className="cta cta-small" href={CALENDARIO}>
            Abrir <span className="cta-long">el calendario</span>
          </a>
        </div>
      </header>

      <main id="contenido">
        <section className="frame hero" aria-labelledby="hero-title">
          <div>
            <p className="kicker">Calendario y agenda de bolsillo</p>
            <h1 id="hero-title">
              Una gota cambia <em>la imagen.</em>
            </h1>
            <p className="lead">
              Cada mes esconde una ilustración y un mensaje bajo tinta hidrocrómica. Tócala para
              verla. Y detrás, una agenda de verdad: notas, festivos de tu comunidad y tus
              dispositivos sincronizados sin crear una cuenta.
            </p>
            <div className="actions">
              <a className="cta" href={CALENDARIO}>
                Abrir el calendario <Arrow />
              </a>
              <a className="link" href="#funciones">
                Ver qué incluye
              </a>
            </div>
            <ul className="facts" aria-label="En pocas palabras">
              <li>Sin registro</li>
              <li>Funciona sin conexión</li>
              <li>Se instala como app</li>
            </ul>
            <UsageStats />
          </div>
          <InkDemo />
        </section>

        <section className="band" id="tinta" aria-labelledby="tinta-title">
          <div className="frame">
            <p className="kicker">La tinta</p>
            <h2 id="tinta-title">Cómo funciona</h2>
            <ol className="steps">
              {STEPS.map(([num, title, text]) => (
                <li key={num}>
                  <span className="stepnum" aria-hidden="true">
                    {num}
                  </span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="frame showcase" aria-labelledby="showcase-title">
          <div className="showcase-copy">
            <p className="kicker">Así se ve</p>
            <h2 id="showcase-title">El mes entero, de un vistazo</h2>
            <p>
              A un lado la imagen del mes; al otro, los días con sus festivos y un punto del color
              de cada nota. Toca un día para ver su agenda y apuntar lo que tengas.
            </p>
          </div>
          <div className="shots">
            <Image
              className="shot shot-wide"
              src="/calendario/screenshot-ancho.png"
              width={1280}
              height={800}
              sizes="(max-width: 900px) 100vw, 760px"
              alt="El calendario de diciembre en el ordenador: la imagen del mes a la izquierda y los días a la derecha, con los festivos en coral y las notas marcadas con puntos de color."
            />
            <Image
              className="shot shot-phone"
              src="/calendario/screenshot-movil.png"
              width={412}
              height={915}
              sizes="220px"
              alt="El mismo calendario en un móvil: la imagen arriba y el mes debajo."
            />
          </div>
        </section>

        <section className="frame features" id="funciones" aria-labelledby="features-title">
          <p className="kicker">Qué incluye</p>
          <h2 id="features-title">Todo lo que cabe en tu calendario</h2>
          <div className="groups">
            {GROUPS.map((group) => (
              <section key={group.id} className="group" aria-labelledby={`g-${group.id}`}>
                <h3 id={`g-${group.id}`} className="group-title">
                  {group.title}
                </h3>
                <ul>
                  {group.items.map(([title, text]) => (
                    <li key={title}>
                      <h4>{title}</h4>
                      <p>{text}</p>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <p className="features-note">
            Y a tu manera: modo oscuro, texto más grande, más contraste, letra más legible y menos
            movimiento.
          </p>
        </section>

        <section className="band band-ink" id="privacidad" aria-labelledby="privacy-title">
          <div className="frame">
            <p className="kicker kicker-light">Privacidad</p>
            <h2 id="privacy-title">Tus notas son tuyas</h2>
            <ul className="pillars">
              {PRIVACY.map(([title, text]) => (
                <li key={title}>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ul>
            <a className="link link-light" href="/calendario/privacidad">
              Qué se guarda y dónde <Arrow />
            </a>
          </div>
        </section>

        <section className="frame install" id="instalar" aria-labelledby="install-title">
          <div>
            <p className="kicker">Instalar</p>
            <h2 id="install-title">Llévalo en el móvil</h2>
            <p className="install-lead">
              No hace falta tienda de apps. Ábrelo en el navegador y añádelo a tu pantalla de
              inicio: se abre como una app y funciona sin conexión.
            </p>
          </div>
          <ul className="install-steps">
            {INSTALL.map(([title, text]) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="closing" aria-labelledby="closing-title">
          <div className="frame closing-inner">
            <h2 id="closing-title">Empieza con una gota.</h2>
            <a className="cta cta-light" href={CALENDARIO}>
              Abrir el calendario <Arrow />
            </a>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="frame footer-grid">
          <div className="footer-brand">
            <span className="brand">
              <DropIcon />
              Tinta Viva
            </span>
            <p>Calendario de bolsillo con tinta hidrocrómica simulada y agenda.</p>
          </div>
          <nav aria-labelledby="f-cal">
            <h2 id="f-cal">Calendario</h2>
            <ul>
              <li>
                <a href={CALENDARIO}>Abrir el calendario</a>
              </li>
              <li>
                <a href="/calendario/agenda">Agenda</a>
              </li>
              <li>
                <a href="/calendario/ajustes">Ajustes</a>
              </li>
              <li>
                <a href="/calendario/cuenta">Tu cuenta</a>
              </li>
            </ul>
          </nav>
          <nav aria-labelledby="f-info">
            <h2 id="f-info">Información</h2>
            <ul>
              <li>
                <a href="#tinta">Cómo funciona</a>
              </li>
              <li>
                <a href="#funciones">Qué incluye</a>
              </li>
              <li>
                <a href="#instalar">Instalar</a>
              </li>
              <li>
                <a href="/calendario/privacidad">Privacidad</a>
              </li>
            </ul>
          </nav>
          <nav aria-labelledby="f-rl">
            <h2 id="f-rl">RedderLabs</h2>
            <ul>
              <li>
                <a href={REDDERLABS} target="_blank" rel="noopener">
                  redderlabs.com
                </a>
              </li>
              {CONNECT.map(([label, href]) => (
                <li key={label}>
                  <a href={href} target="_blank" rel="noopener">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="frame footer-end">
          <span>© 2026 RedderLabs</span>
          <span>Prototipo digital de calendario hidrocrómico</span>
        </div>
      </footer>
    </>
  );
}
