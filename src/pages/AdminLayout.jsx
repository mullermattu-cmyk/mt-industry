
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

const menuSections = [
  {
    label: 'WORKSPACE',
   items: [
  { name: 'Dashboard', path: '/mt-punk/dashboard', icon: '▦' },
  { name: 'Homepage', path: '/mt-punk/dashboard/homepage', icon: '⌂' },
  { name: 'Richieste', path: '/mt-punk/dashboard/richieste', icon: '✉' },
  { name: 'Portfolio', path: '/mt-punk/dashboard/portfolio', icon: '▧' },
  { name: 'Selected Works', path: '/mt-punk/dashboard/selected-works', icon: '✦' },
  { name: 'Archivio media', path: '/mt-punk/dashboard/media', icon: '▤' },
]
  },
  {
    label: 'GESTIONE',
    items: [
      { name: 'Collaboratori', path: '/mt-punk/dashboard/collaboratori', icon: '♙' },
      { name: 'Clienti', path: '/mt-punk/dashboard/clienti', icon: '◈' },
      { name: 'Servizi', path: '/mt-punk/dashboard/servizi', icon: '◇' },
    ]
  },
  {
    label: 'SISTEMA',
    items: [
      { name: 'Impostazioni', path: '/mt-punk/dashboard/impostazioni', icon: '⚙' },
    ]
  }
]

export default function AdminLayout() {
  const navigate = useNavigate()

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut()

    if (error) {
      alert('Non è stato possibile effettuare la disconnessione.')
      return
    }

    navigate('/mt-punk', { replace: true })
  }

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-brand">
          <span>MT INDUSTRY</span>
          <small>PRIVATE ADMINISTRATION</small>
        </div>

        <nav className="admin-sidebar-nav">
          {menuSections.map((section) => (
            <div className="admin-menu-section" key={section.label}>
              <p>{section.label}</p>

              {section.items.map((item) => (
                <NavLink
                  to={item.path}
                  key={item.path}
                  end={item.path === '/mt-punk/dashboard'}
                  className={({ isActive }) =>
                    `admin-nav-link ${isActive ? 'active' : ''}`
                  }
                >
                  <span className="admin-nav-icon">{item.icon}</span>
                  <span>{item.name}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <button className="admin-logout" onClick={handleLogout}>
          ESCI DALL'AMMINISTRAZIONE ↗
        </button>
      </aside>

      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  )
}
