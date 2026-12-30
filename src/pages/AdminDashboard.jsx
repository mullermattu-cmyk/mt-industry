
import { useNavigate } from 'react-router-dom'

const sections = [
  {
    title: 'Richieste',
    description: 'Gestisci i contatti ricevuti dai clienti.',
    icon: '01',
    path: '/mt-punk/dashboard/richieste'
  },
  {
    title: 'Portfolio',
    description: 'Gestisci fotografie, video e progetti.',
    icon: '02',
    path: '/mt-punk/dashboard/portfolio'
  },
  {
  title: 'Collaboratori',
  description: 'Gestisci profili e lavori dei collaboratori.',
  icon: '03',
  path: '/mt-punk/dashboard/collaboratori'
},
  {
    title: 'Clienti',
    description: 'Gestisci clienti e progetti realizzati.',
    icon: '04'
  },
  {
    title: 'Servizi',
    description: 'Modifica i servizi offerti da MT Industry.',
    icon: '05'
  },
  {
    title: 'Impostazioni',
    description: 'Personalizza le impostazioni del sito.',
    icon: '06'
  }
]

export default function AdminDashboard() {
  const navigate = useNavigate()

  return (
    <div className="admin-dashboard">

      <section className="dashboard-welcome">
        <p className="dashboard-label">CONTROL PANEL</p>

        <h1>
          Dashboard<span>.</span>
        </h1>

        <p>
          Benvenuto nell'area amministrativa di MT Industry.
        </p>
      </section>

      <section className="dashboard-sections">

        {sections.map((section) => (
          <article
            className="dashboard-card"
            key={section.icon}
            onClick={() => {
              if (section.path) {
                navigate(section.path)
              }
            }}
            style={{
              cursor: section.path ? 'pointer' : 'default'
            }}
          >
            <span className="dashboard-card-number">
              {section.icon}
            </span>

            <h2>{section.title}</h2>

            <p>{section.description}</p>

            <span className="dashboard-card-status">
              {section.path
                ? 'APRI SEZIONE ↗'
                : 'IN CONFIGURAZIONE'}
            </span>
          </article>
        ))}

      </section>

      <footer className="dashboard-footer">
        MT INDUSTRY · PRIVATE AREA
      </footer>

    </div>
  )
}
