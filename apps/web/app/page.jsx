import DropIcon from "../components/DropIcon";
import InkDemo from "../components/InkDemo";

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

// /calendario es un HTML estático (rewrite en next.config.mjs): enlace normal, no <Link>.
const CALENDARIO = "/calendario";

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
            </div>
          </div>
          <InkDemo />
        </div>

        <section className="details" id="como">
          <h2>Cómo funciona la tinta</h2>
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
      </main>

      <footer className="frame end">
        <span>Tinta Viva · Prototipo digital de calendario hidrocrómico · RedderLabs</span>
        <a href={CALENDARIO}>Abrir el calendario →</a>
      </footer>
    </>
  );
}
