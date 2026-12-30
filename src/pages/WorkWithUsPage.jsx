
import { Link } from 'react-router-dom'
import workHero from '../assets/work-with-us-hero.jpg'
import '../App.css'

const opportunities = [
  {
    number: '01',
    title: 'Photographers',
    description:
      'Fotografi con una propria visione artistica, attenzione alla composizione e passione per il racconto attraverso le immagini.'
  },
  {
    number: '02',
    title: 'Videographers',
    description:
      'Videomaker interessati alla produzione audiovisiva, al linguaggio cinematografico e alla creazione di contenuti visivi.'
  },
  {
    number: '03',
    title: 'Creative Minds',
    description:
      'Persone creative con idee, competenze e prospettive nuove da portare all’interno dei nostri progetti.'
  }
]

export default function WorkWithUsPage() {
  return (
    <div className="site work-page">

      <header className="navbar">
        <Link to="/" className="brand">
          MT INDUSTRY
        </Link>

        <nav>
          <Link to="/#portfolio">Portfolio</Link>
          <Link to="/studio">Studio</Link>
          <Link to="/collaboratori">Collaborators</Link>
          <Link to="/clienti">Clients</Link>
          <Link to="/contatti">Contatti</Link>
          <Link to="/lavora-con-noi">Lavora con noi</Link>
        </nav>
      </header>

      <main>

        {/* HERO */}

        <section
  className="work-hero cinematic-work-hero"
  style={{
    backgroundImage: `
      linear-gradient(
        90deg,
        rgba(0,0,12,0.88) 0%,
        rgba(0,0,12,0.55) 55%,
        rgba(0,0,12,0.25) 100%
      ),
      url(${workHero})
    `
  }}
>

          <p className="work-eyebrow">
            MT INDUSTRY / COLLABORATIONS
          </p>

          <h1>
            Create something
            <br />
            <span>meaningful.</span>
          </h1>

          <p className="work-hero-description">
            Le idee migliori nascono dall'incontro
            tra visioni, persone e prospettive diverse.
          </p>

          <a href="#opportunities" className="work-scroll">
            DISCOVER OPPORTUNITIES ↓
          </a>

        </section>


        {/* INTRODUZIONE */}

        <section className="work-introduction cinematic-work-section">

          <div className="work-section-label">
            <span>01 / ABOUT COLLABORATION</span>
          </div>

          <div className="work-introduction-content">

            <h2>
              Different visions.
              <br />
              <span>One direction.</span>
            </h2>

            <div>
              <p>
                MT Industry è un progetto indipendente dedicato
                alla fotografia e alla videografia.
              </p>

              <p>
                Crediamo nel valore delle persone, nella
                contaminazione creativa e nella possibilità
                di costruire qualcosa di significativo
                attraverso collaborazioni autentiche.
              </p>

              <p>
                Non cerchiamo semplicemente collaboratori.
                Cerchiamo persone con una propria identità
                visiva, idee e voglia di sperimentare.
              </p>
            </div>

          </div>

        </section>


        {/* OPPORTUNITÀ */}

       <section className="work-opportunities cinematic-work-section" id="opportunities">

          <div className="work-section-label">
            <span>02 / WHO WE ARE LOOKING FOR</span>
          </div>

          <div className="work-opportunities-heading">
            <p>OPEN TO NEW TALENT</p>

            <h2>
              Who can <span>join us?</span>
            </h2>
          </div>

          <div className="work-opportunities-grid">

            {opportunities.map((item) => (
              <article
                className="work-opportunity-card"
                key={item.number}
              >

                <span className="work-opportunity-number">
                  {item.number}
                </span>

                <h3>{item.title}</h3>

                <p>{item.description}</p>

                <span className="work-opportunity-line" />

              </article>
            ))}

          </div>

        </section>


        {/* CANDIDATURA */}

       <section className="work-application cinematic-work-application">

          <p className="work-eyebrow">
            MT INDUSTRY / GET IN TOUCH
          </p>

          <h2>
            Let's create
            <br />
            <span>together.</span>
          </h2>

          <p>
            Hai un progetto, un portfolio o semplicemente
            una visione che vorresti condividere?
            Ci piacerebbe conoscerti.
          </p>

          <a
            href="mailto:mt.industry.photo.video@gmail.com?subject=Collaborazione%20MT%20Industry"
            className="work-email-button"
          >
            SEND YOUR PORTFOLIO ↗
          </a>

          <span className="work-application-email">
            mt.industry.photo.video@gmail.com
          </span>

        </section>

      </main>

    </div>
  )
}
