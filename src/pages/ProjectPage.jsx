
import { useParams, Link, useLocation, useNavigate } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import '../App.css'

const PUBLIC_BUCKET = 'mt-industry-published'

function getPublicUrl(path) {
  if (!path) return null

  const { data } = supabase.storage
    .from(PUBLIC_BUCKET)
    .getPublicUrl(path)

  return data.publicUrl
}

function ProjectPage() {
  const { slug } = useParams()
  const location = useLocation()
  const navigate = useNavigate()

  const [project, setProject] = useState(null)
  const [projects, setProjects] = useState([])
  const [media, setMedia] = useState([])
  const [selectedMediaIndex, setSelectedMediaIndex] = useState(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [isTransitioning, setIsTransitioning] = useState(false)

  const transitionTimer = useRef(null)

  const heroMedia = media.find(item => item.is_cover) || media.find(
    item => item.media_type === 'photo'
  ) || media[0] || null

  const gallery = media.filter(item => item.id !== heroMedia?.id)

  const previousProject = projects.find(
    (item, index) =>
      item.slug === slug && index > 0
  )
    ? projects[projects.findIndex(item => item.slug === slug) - 1]
    : null

  const nextProject = projects[
    projects.findIndex(item => item.slug === slug) + 1
  ] || null

  // Caricamento progetto e contenuti da Supabase

  useEffect(() => {
    let cancelled = false

    async function loadProject() {
      setLoading(true)
      setError(false)
      setProject(null)
      setMedia([])
      setSelectedMediaIndex(null)

      const { data: projectData, error: projectError } = await supabase
        .from('projects')
        .select('id, title, slug, category, description, status, sort_order')
        .eq('slug', slug)
        .eq('status', 'published')
        .maybeSingle()

      if (cancelled) return

      if (projectError || !projectData) {
        console.error('Errore caricamento progetto:', projectError)
        setError(true)
        setLoading(false)
        return
      }

      setProject(projectData)

      // Caricamento media collegati al progetto

      const { data: relations, error: mediaError } = await supabase
        .from('project_media')
        .select(`
          id,
          media_asset_id,
          sort_order,
                    is_cover,
          crop_x,
          crop_y,
          crop_zoom,
          crop_aspect_ratio,
          description,
          alt_text,
          media_assets (
            id,
            media_type,
            mime_type,
            published_mime_type,
            status,
            published_storage_path
          )
        `)
        .eq('project_id', projectData.id)
        .order('sort_order', { ascending: true })

      if (cancelled) return

      if (mediaError) {
        console.error('Errore caricamento media:', mediaError)
        setError(true)
        setLoading(false)
        return
      }

      const formattedMedia = (relations || [])
        .filter(item =>
          item.media_assets?.status === 'published' &&
          item.media_assets?.published_storage_path
        )
        .map(item => ({
          id: item.id,
          assetId: item.media_asset_id,
          media_type: item.media_assets.media_type,
          mime_type:
            item.media_assets.published_mime_type ||
            item.media_assets.mime_type,
          url: getPublicUrl(
            item.media_assets.published_storage_path
          ),
                    is_cover: item.is_cover,
          crop_x: item.crop_x ?? 50,
          crop_y: item.crop_y ?? 50,
          crop_zoom: item.crop_zoom ?? 1,
          crop_aspect_ratio: item.crop_aspect_ratio || '16:9',
          description: item.description,
          alt: item.alt_text
        }))
        .filter(item => item.url)
        .sort((a, b) => {
          if (a.is_cover !== b.is_cover) {
            return a.is_cover ? -1 : 1
          }

          return 0
        })

      if (!cancelled) {
        setMedia(formattedMedia)
        setLoading(false)
      }

      // Caricamento elenco progetti pubblicati per la navigazione

      const { data: projectList, error: listError } = await supabase
        .from('projects')
        .select('id, title, slug, sort_order')
        .eq('status', 'published')
        .order('sort_order', { ascending: true })

      if (!cancelled && !listError) {
        setProjects(projectList || [])
      }
    }

    loadProject()

    return () => {
      cancelled = true
    }
  }, [slug])

  // Torna in cima quando cambia progetto

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'instant'
    })

    setSelectedMediaIndex(null)
    setIsTransitioning(false)

    if (transitionTimer.current) {
      clearTimeout(transitionTimer.current)
      transitionTimer.current = null
    }

    return () => {
      if (transitionTimer.current) {
        clearTimeout(transitionTimer.current)
      }
    }
  }, [location.pathname])

  // Transizione tra progetti

  const changeProject = (event, path) => {
    event.preventDefault()

    if (isTransitioning) return

    setIsTransitioning(true)

    transitionTimer.current = setTimeout(() => {
      navigate(path)
    }, 450)
  }

  // Apertura e chiusura visualizzazione media

  const closeViewer = () => {
    setSelectedMediaIndex(null)
  }

  const showPreviousMedia = () => {
    setSelectedMediaIndex(current =>
      current === 0 ? gallery.length - 1 : current - 1
    )
  }

  const showNextMedia = () => {
    setSelectedMediaIndex(current =>
      current === gallery.length - 1 ? 0 : current + 1
    )
  }

  // Controlli da tastiera

  useEffect(() => {
    if (selectedMediaIndex === null) return

    const handleKeyDown = event => {
      if (event.key === 'Escape') {
        closeViewer()
      }

      if (event.key === 'ArrowLeft' && gallery.length > 1) {
        showPreviousMedia()
      }

      if (event.key === 'ArrowRight' && gallery.length > 1) {
        showNextMedia()
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [selectedMediaIndex, gallery.length])

  // Blocca lo scorrimento quando la visualizzazione è aperta

  useEffect(() => {
    document.body.style.overflow =
      selectedMediaIndex !== null ? 'hidden' : ''

    return () => {
      document.body.style.overflow = ''
    }
  }, [selectedMediaIndex])

  const projectPosition = projects.findIndex(
    item => item.slug === slug
  )

  if (loading) {
    return (
      <main className="project-page">
        <div className="project-not-found">
          <p>LOADING PROJECT...</p>
        </div>
      </main>
    )
  }

  if (error || !project) {
    return (
      <main className="project-not-found">
        <h1>Project not found.</h1>
        <Link to="/">TORNA AL PORTFOLIO</Link>
      </main>
    )
  }

  return (
    <main className="project-page">

      {/* TRANSIZIONE */}

      <div
        className={`project-transition ${isTransitioning ? 'active' : ''}`}
        aria-hidden="true"
      />

      {/* NAVIGAZIONE */}

      <header className="project-navbar">
        <Link to="/" className="project-brand">
          MT INDUSTRY
        </Link>

        <Link to="/" className="project-back">
          ← BACK TO PORTFOLIO
        </Link>
      </header>

      {/* HERO PROGETTO */}

      <section className="project-hero">

        {heroMedia ? (
                   <div
            className="project-image-trigger project-cover-trigger"
            style={{
              aspectRatio: heroMedia.crop_aspect_ratio.replace(':', ' / '),
              overflow: 'hidden'
            }}
          >

            {heroMedia.media_type === 'video' ? (
              <video
                src={heroMedia.url}
                className="project-cover"
                controls
                playsInline
                preload="auto"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: `${heroMedia.crop_x}% ${heroMedia.crop_y}%`,
                  transform: `scale(${heroMedia.crop_zoom})`,
                  transformOrigin: `${heroMedia.crop_x}% ${heroMedia.crop_y}%`
                }}
              />
            ) : (
              <img
  src={heroMedia.url}
  alt={project.title}
  className="project-cover"
  style={{
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    objectPosition: `${heroMedia.crop_x}% ${heroMedia.crop_y}%`,
    transform: `scale(${heroMedia.crop_zoom})`,
    transformOrigin: `${heroMedia.crop_x}% ${heroMedia.crop_y}%`
  }}
/>
            )}

          </div>
        ) : (
          <div className="project-cover-placeholder">
            MEDIA NON ANCORA DISPONIBILE
          </div>
        )}

        <div className="project-hero-overlay">
          <p>MT INDUSTRY · SELECTED WORKS</p>
          <h1>{project.title}</h1>
          <span>{project.category}</span>
        </div>

        <div className="project-counter">
          PROJECT {String(projectPosition + 1).padStart(2, '0')}
          {' / '}
          {String(projects.length).padStart(2, '0')}
        </div>

      </section>

      {/* INTRODUZIONE */}

      <section className="project-introduction">

        <div className="project-intro-label">
          <span>THE PROJECT</span>
          <span>{project.category}</span>
        </div>

        <div className="project-intro-content">
          <h2>{project.title}</h2>
          <p>{project.description}</p>
        </div>

      </section>

      {/* GALLERIA */}

      {gallery.length > 0 && (
        <section className="project-gallery">

          <div className="project-gallery-heading">
            <span>01 — VISUAL ARCHIVE</span>
            <span>{media.length} MEDIA</span>
          </div>

          <div className="project-gallery-grid">

            {gallery.map((item, index) => (

              <div
                className="project-gallery-item"
                key={item.id}
              >

                {item.media_type === 'video' ? (
                  <div
  className="project-video-card"
  style={{
    aspectRatio: item.crop_aspect_ratio.replace(':', ' / '),
    overflow: 'hidden'
  }}
>
  <video
    src={item.url}
    controls
    playsInline
    preload="auto"
    style={{
      width: '100%',
      height: '100%',
      objectFit: 'cover',
      objectPosition: `${item.crop_x}% ${item.crop_y}%`,
      transform: `scale(${item.crop_zoom})`,
      transformOrigin: `${item.crop_x}% ${item.crop_y}%`
    }}
  />

                    <button
                      type="button"
                      className="project-video-expand"
                      onClick={() => setSelectedMediaIndex(index)}
                      aria-label="Apri video ingrandito"
                    >
                      <span>APRI VIDEO ↗</span>
                    </button>

                  </div>
                ) : (
                 <button
  type="button"
  className="project-gallery-image-button"
  onClick={() => setSelectedMediaIndex(index)}
  aria-label={`Apri fotografia ${index + 1}`}
  style={{
    aspectRatio: item.crop_aspect_ratio.replace(':', ' / '),
    overflow: 'hidden'
  }}
>
                    <img
  src={item.url}
  alt={
    item.alt ||
    `${project.title} - fotografia ${index + 1}`
  }
  loading="lazy"
  style={{
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    objectPosition: `${item.crop_x}% ${item.crop_y}%`,
    transform: `scale(${item.crop_zoom})`,
    transformOrigin: `${item.crop_x}% ${item.crop_y}%`
  }}
/>
                  </button>
                )}

              </div>

            ))}

          </div>

        </section>
      )}

      {/* NAVIGAZIONE TRA PROGETTI */}

      <footer className="project-navigation">

        <div className="project-navigation-label">
          CONTINUE EXPLORING
        </div>

        <div className="project-navigation-links">

          {previousProject ? (
            <Link
              to={`/portfolio/${previousProject.slug}`}
              className="project-nav-link"
              onClick={event =>
                changeProject(
                  event,
                  `/portfolio/${previousProject.slug}`
                )
              }
            >
              <span>← PREVIOUS PROJECT</span>
              <h3>{previousProject.title}</h3>
            </Link>
          ) : (
            <div />
          )}

          {nextProject ? (
            <Link
              to={`/portfolio/${nextProject.slug}`}
              className="project-nav-link project-nav-next"
              onClick={event =>
                changeProject(
                  event,
                  `/portfolio/${nextProject.slug}`
                )
              }
            >
              <span>NEXT PROJECT →</span>
              <h3>{nextProject.title}</h3>
            </Link>
          ) : (
            <Link
              to="/"
              className="project-nav-link project-nav-next"
            >
              <span>BACK TO PORTFOLIO →</span>
              <h3>All Projects</h3>
            </Link>
          )}

        </div>

      </footer>

      {/* VISUALIZZAZIONE MEDIA INGRANDITA */}

      {selectedMediaIndex !== null && gallery[selectedMediaIndex] && (

        <div
          className="lightbox"
          onClick={closeViewer}
          role="dialog"
          aria-modal="true"
          aria-label="Visualizzazione media"
        >

          <button
            type="button"
            className="lightbox-close"
            onClick={closeViewer}
            aria-label="Chiudi"
          >
            ×
          </button>

          <div
            className="lightbox-content"
            onClick={event => event.stopPropagation()}
          >

            {gallery.length > 1 && (
              <button
                type="button"
                className="lightbox-arrow lightbox-prev"
                onClick={showPreviousMedia}
                aria-label="Media precedente"
              >
                ‹
              </button>
            )}

            {gallery[selectedMediaIndex].media_type === 'video' ? (
              <video
                src={gallery[selectedMediaIndex].url}
                className="lightbox-image"
                controls
                autoPlay
                playsInline
              />
            ) : (
              <img
                src={gallery[selectedMediaIndex].url}
                alt={`${project.title} - fotografia`}
                className="lightbox-image"
              />
            )}

            {gallery.length > 1 && (
              <button
                type="button"
                className="lightbox-arrow lightbox-next"
                onClick={showNextMedia}
                aria-label="Media successivo"
              >
                ›
              </button>
            )}

          </div>

          <div className="lightbox-counter">
            {String(selectedMediaIndex + 1).padStart(2, '0')}
            {' / '}
            {String(gallery.length).padStart(2, '0')}
          </div>

        </div>

      )}

    </main>
  )
}

export default ProjectPage
