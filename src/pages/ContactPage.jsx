
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { portfolioData } from '../data/portfolioData'
import '../App.css'

function ContactPage() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [feedbackType, setFeedbackType] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()

    setIsSubmitting(true)
    setFeedback('')
    setFeedbackType('')

    const form = event.currentTarget
    const formData = new FormData(form)

    const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL

    if (!publishableKey || !supabaseUrl) {
      setFeedback('Configurazione del modulo non trovata. Riprova più tardi.')
      setFeedbackType('error')
      setIsSubmitting(false)
      return
    }

    const requestData = {
      first_name: formData.get('first_name'),
      last_name: formData.get('last_name'),
      email: formData.get('email'),
      service: formData.get('service'),
      project_date: formData.get('project_date') || null,
      description: formData.get('description'),
    }

    try {
      const response = await fetch(
        `${supabaseUrl}/functions/v1/submit-project-request`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': publishableKey,
          },
          body: JSON.stringify(requestData),
        }
      )

      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(
          result.error || 'Non è stato possibile inviare la richiesta.'
        )
      }

      setFeedback('Richiesta inviata correttamente. Ti contatteremo al più presto.')
      setFeedbackType('success')
      form.reset()

    } catch (error) {
      console.error('Errore invio richiesta:', error)

      setFeedback(
        error.message || 'Si è verificato un errore. Riprova più tardi.'
      )
      setFeedbackType('error')

    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="contact-page">

      {/* MENU */}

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


      {/* INTRODUZIONE */}

      <section className="contact-section cinematic-reveal">

        <div className="contact-visual cinematic-contact-visual">

          <img
            src={portfolioData.selectedPhotos[2]?.mediaUrl}
            alt="MT Industry"
          />

          <div className="contact-visual-overlay" />

          <div className="contact-visual-text">

            <p>MT INDUSTRY / GET IN TOUCH</p>

            <h2>
              Let's create
              <br />
              <span>something unique.</span>
            </h2>

            <p>
              Ogni progetto inizia con un'idea.
              Raccontaci la tua.
            </p>

          </div>

        </div>


        {/* MODULO */}

        <div className="contact-form-container cinematic-contact-form">

          <div className="contact-heading">

            <p>START A PROJECT</p>

            <h2>
              Parliamo del tuo
              <br />
              <span>prossimo progetto.</span>
            </h2>

            <p>
              Compila il modulo e raccontaci cosa
              vorresti realizzare.
            </p>

          </div>


          <form className="contact-form" onSubmit={handleSubmit}>

            <div className="contact-field-row">

              <div className="contact-field">
                <label>Nome</label>
                <input
                  type="text"
                  name="first_name"
                  placeholder="Il tuo nome"
                  maxLength="100"
                  required
                />
              </div>

              <div className="contact-field">
                <label>Cognome</label>
                <input
                  type="text"
                  name="last_name"
                  placeholder="Il tuo cognome"
                  maxLength="100"
                  required
                />
              </div>

            </div>


            <div className="contact-field">
              <label>Email</label>
              <input
                type="email"
                name="email"
                placeholder="La tua email"
                maxLength="254"
                required
              />
            </div>


            <div className="contact-field">

              <label>Servizio richiesto</label>

              <select name="service" defaultValue="" required>
                <option value="" disabled>
                  Seleziona un servizio
                </option>
                <option>Photography</option>
                <option>Videography</option>
                <option>Photography & Videography</option>
                <option>Creative Projects</option>
                <option>Altro</option>
              </select>

            </div>


            <div className="contact-field">
              <label>Data del progetto (facoltativa)</label>
              <input
                type="date"
                name="project_date"
              />
            </div>


            <div className="contact-field">
              <label>Descrizione del progetto</label>
              <textarea
                name="description"
                rows="5"
                maxLength="5000"
                placeholder="Raccontaci la tua idea..."
                required
              />
            </div>


            <button
              type="submit"
              className="contact-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'INVIO IN CORSO...' : 'INVIA RICHIESTA ↗'}
            </button>

            {feedback && (
              <p
                className={`contact-form-feedback ${feedbackType}`}
                role={feedbackType === 'error' ? 'alert' : 'status'}
              >
                {feedback}
              </p>
            )}

          </form>

        </div>

      </section>


      {/* RITORNO ALLA HOME */}

      <footer className="contact-footer">
        <Link to="/">MT INDUSTRY</Link>
        <p>PHOTOGRAPHY · VIDEOGRAPHY</p>
      </footer>

    </main>
  )
}

export default ContactPage
