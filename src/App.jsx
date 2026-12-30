
import {
  Link,
  Routes,
  Route,
  useParams
} from 'react-router-dom'

import WorkWithUsPage from './pages/WorkWithUsPage'
import AdminPortfolio from './pages/AdminPortfolio'
import { portfolioData } from './data/portfolioData'
import ProjectPage from './pages/ProjectPage'
import AlbumPage from './pages/AlbumPage'
import './App.css'
import AdminSelectedWorks from './pages/AdminSelectedWorks'
import StudioPage from './pages/StudioPage'
import ContactPage from './pages/ContactPage'
import AdminLogin from './pages/AdminLogin'
import AdminDashboard from './pages/AdminDashboard'
import AdminProtectedRoute from './pages/AdminProtectedRoute'
import AdminRequests from './pages/AdminRequests'
import AdminMedia from './pages/AdminMedia'
import AdminLayout from './pages/AdminLayout'
import AdminCollaborators from './pages/AdminCollaborators'
import CollaboratorsPage from './pages/CollaboratorsPage'
import ClientsPage from './pages/ClientsPage'
import AdminHomepage from './pages/AdminHomepage'
import HomePage from './pages/HomePage'


// RICONOSCIMENTO AUTOMATICO: ALBUM O PROGETTO

function PortfolioEntryPage() {
  const { slug } = useParams()

  const isAlbum = portfolioData.albums.some(
    (album) => album.slug === slug
  )

  if (isAlbum) {
    return <AlbumPage />
  }

  return <ProjectPage />
}


// ROUTES PRINCIPALI

function App() {
  return (
    <Routes>

      {/* ACCESSO AMMINISTRATORE */}
      <Route
        path="/mt-punk"
        element={<AdminLogin />}
      />

      {/* AREA AMMINISTRATIVA */}
      <Route
        path="/mt-punk/dashboard"
        element={
          <AdminProtectedRoute>
            <AdminLayout />
          </AdminProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />

        <Route
          path="homepage"
          element={<AdminHomepage />}
        />

        <Route
          path="richieste"
          element={<AdminRequests />}
        />

        <Route
          path="portfolio"
          element={<AdminPortfolio />}
        />
<Route
  path="selected-works"
  element={<AdminSelectedWorks />}
/>
        <Route
          path="collaboratori"
          element={<AdminCollaborators />}
        />

        <Route
          path="media"
          element={<AdminMedia />}
        />
      </Route>

      {/* SITO PUBBLICO */}
      <Route
        path="/"
        element={<HomePage />}
      />

      <Route
        path="/studio"
        element={<StudioPage />}
      />

      <Route
        path="/lavora-con-noi"
        element={<WorkWithUsPage />}
      />

      <Route
        path="/clienti"
        element={<ClientsPage />}
      />

      <Route
        path="/collaboratori"
        element={<CollaboratorsPage />}
      />

      <Route
        path="/collaboratori/:slug"
        element={<CollaboratorsPage />}
      />

      <Route
        path="/contatti"
        element={<ContactPage />}
      />

      <Route
        path="/portfolio/:slug"
        element={<PortfolioEntryPage />}
      />

      {/* PAGINA NON TROVATA */}
      <Route
        path="*"
        element={
          <main className="project-not-found">
            <h1>Page not found.</h1>
            <Link to="/">TORNA ALLA HOMEPAGE</Link>
          </main>
        }
      />

    </Routes>
  )
}

export default App
