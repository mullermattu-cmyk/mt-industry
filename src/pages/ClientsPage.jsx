
import { Link } from 'react-router-dom'
import '../App.css'

export default function ClientsPage() {
  return (
    <div className="site">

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

      <main className="clients-page">

<section className="clients-hero cinematic-reveal">          <p>MT INDUSTRY / CLIENTS</p>

          <h1>Our <span>Clients.</span></h1>

          <div className="clients-divider" />

          <h2>WORK IN PROGRESS</h2>

          <p>
            A new space is coming soon.
          </p>
        </section>

      </main>

    </div>
  )
}
