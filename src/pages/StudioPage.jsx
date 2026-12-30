
import { Link } from 'react-router-dom'
import { portfolioData } from '../data/portfolioData'
import '../App.css'

function StudioPage() {
  return (
    <main className="studio-page">
{/* MENU SUPERIORE */}

<header className="navbar studio-navbar">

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
      {/* HERO */}

      <section className="studio-hero">

        <div className="studio-hero-content">
          <p className="studio-eyebrow">
            MT INDUSTRY / OUR STUDIO
          </p>

          <h1>
            Behind the <span>Vision.</span>
          </h1>

          <p>
            Immagini, movimento e sensibilità creativa.
            Raccontiamo storie attraverso la fotografia
            e il linguaggio cinematografico.
          </p>

          <a href="#studio-story" className="studio-hero-link">
            SCOPRI IL NOSTRO STUDIO ↓
          </a>
        </div>

        <div className="studio-hero-image">
          <img
            src={portfolioData.selectedPhotos[2]?.mediaUrl}
            alt="MT Industry - Studio"
          />
        </div>

      </section>


      {/* PRESENTAZIONE */}

      <section className="studio-story" id="studio-story">

        <div className="studio-section-label">
          <span>01</span>
          <p>WHO WE ARE</p>
        </div>

        <div className="studio-story-content">
          <h2>
            Ogni immagine
            <br />
            <span>ha una storia.</span>
          </h2>

          <p>
            MT INDUSTRY nasce dalla passione per la fotografia
            e la produzione audiovisiva. Il nostro obiettivo
            è trasformare momenti, luoghi e persone in racconti
            visivi capaci di lasciare un'impressione.
          </p>

          <p>
            Attraverso attenzione ai dettagli, ricerca estetica
            e sensibilità creativa, sviluppiamo immagini
            che esprimono l'identità di ogni progetto.
          </p>
        </div>

      </section>


      {/* FILOSOFIA */}

      <section className="studio-vision">

        <div className="studio-vision-image">
          <img
            src={portfolioData.selectedPhotos[0]?.mediaUrl}
            alt="Visione fotografica MT Industry"
          />
        </div>

        <div className="studio-vision-content">

          <div className="studio-section-label">
            <span>02</span>
            <p>OUR APPROACH</p>
          </div>

          <h2>
            Beyond the
            <br />
            <span>ordinary.</span>
          </h2>

          <p>
            Non si tratta soltanto di fotografare ciò che
            vediamo, ma di interpretarlo. Ogni progetto
            richiede una prospettiva, un'atmosfera e
            un linguaggio visivo specifico.
          </p>

        </div>

      </section>


      {/* SERVIZI */}

      <section className="studio-services">

        <div className="studio-section-label">
          <span>03</span>
          <p>WHAT WE DO</p>
        </div>

        <div className="studio-services-heading">
          <h2>
            Our <span>Expertise.</span>
          </h2>

          <p>
            Soluzioni visive sviluppate per raccontare
            identità, esperienze e progetti.
          </p>
        </div>

        <div className="studio-services-grid">

          <article>
            <span>01</span>
            <h3>Photography</h3>
            <p>
              Fotografia di eventi, concerti, automotive,
              ritratti e progetti commerciali.
            </p>
          </article>

          <article>
            <span>02</span>
            <h3>Videography</h3>
            <p>
              Produzioni video, contenuti cinematografici
              e storytelling audiovisivo.
            </p>
          </article>

          <article>
            <span>03</span>
            <h3>Creative Projects</h3>
            <p>
              Progetti visivi personalizzati, collaborazioni
              e produzioni creative.
            </p>
          </article>

        </div>

      </section>


      {/* IMMAGINE FINALE */}

      <section className="studio-final">

        <img
          src={portfolioData.selectedPhotos[1]?.mediaUrl}
          alt="MT Industry visual storytelling"
        />

        <div className="studio-final-overlay" />

        <div className="studio-final-content">
          <p>MT INDUSTRY</p>
          <h2>
            Every frame.
            <br />
            <span>A story.</span>
          </h2>

          <Link to="/" className="studio-final-link">
            ESPLORA IL PORTFOLIO ↗
          </Link>
        </div>

      </section>


      {/* FOOTER */}

      <footer className="studio-footer">
        <Link to="/">MT INDUSTRY</Link>
        <span>PHOTOGRAPHY · VIDEOGRAPHY</span>
        <span>© MT INDUSTRY</span>
      </footer>

    </main>
  )
}

export default StudioPage
