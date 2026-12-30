import { useParams, Link, useNavigate } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { portfolioData } from '../data/portfolioData'
import { supabase } from '../lib/supabase'
import '../App.css'

const PUBLIC_BUCKET = 'mt-industry-published'

const albumCoverSlots = {
  concerti: 'homepage_album_cover_concerti',
  automobili: 'homepage_album_cover_automobili',
  paesaggi: 'homepage_album_cover_paesaggi',
  ritratti: 'homepage_album_cover_ritratti',
  eventi: 'homepage_album_cover_eventi'
}

function getMediaUrl(media) {
  if (!media) return null
  if (typeof media === 'string') return media
  return media.url || media.mediaUrl || null
}

function MediaPlaceholder() {
  return (
    <div className="album-page-placeholder-content">
      <span className="album-page-placeholder-line" />
      <p>MEDIA NON ANCORA DISPONIBILE</p>
      <span className="album-page-placeholder-brand">MT INDUSTRY</span>
    </div>
  )
}

function AlbumPage() {
  const { slug } = useParams()
  const navigate = useNavigate()

  const albumIndex = portfolioData.albums.findIndex(
    item => item.slug === slug
  )

  const staticAlbum = portfolioData.albums[albumIndex]

  const [databaseAlbum, setDatabaseAlbum] = useState(null)
  const [albumProjects, setAlbumProjects] = useState([])
  const [loadingProjects, setLoadingProjects] = useState(true)

  const [selectedImageIndex, setSelectedImageIndex] = useState(null)
  const [isLeaving, setIsLeaving] = useState(false)
  const [dynamicCoverUrl, setDynamicCoverUrl] = useState(null)

  const album = databaseAlbum || staticAlbum

  const transitionTimer = useRef(null)
  // Caricamento album e progetti collegati da Supabase

  useEffect(() => {
    let cancelled = false

    async function loadAlbumProjects() {
      setLoadingProjects(true)
      setDatabaseAlbum(null)
      setAlbumProjects([])

      const { data: albumData, error: albumError } = await supabase
        .from('albums')
        .select('id, name, slug, category, description, status')
        .eq('slug', slug)
        .eq('status', 'published')
        .maybeSingle()

      if (cancelled) return

      if (albumError || !albumData) {
        console.error('Errore caricamento album:', albumError)
        setLoadingProjects(false)
        return
      }

      setDatabaseAlbum(albumData)

      const { data: relations, error: projectsError } = await supabase
        .from('album_projects')
        .select(`
          id,
          sort_order,
          projects!inner (
            id,
            title,
            slug,
            description,
            status,
            project_media (
              id,
              sort_order,
              is_cover,
              media_assets (
                id,
                status,
                published_storage_path
              )
            )
          )
        `)
        .eq('album_id', albumData.id)
        .eq('projects.status', 'published')
        .order('sort_order', { ascending: true })

      if (cancelled) return

      if (projectsError) {
        console.error('Errore caricamento progetti:', projectsError)
        setLoadingProjects(false)
        return
      }

      const formattedProjects = (relations || [])
        .map(relation => {
          const project = relation.projects

          if (!project) return null

          const publishedMedia = (project.project_media || [])
            .filter(item =>
              item.media_assets?.status === 'published' &&
              item.media_assets?.published_storage_path
            )
            .sort((a, b) => {
              if (a.is_cover !== b.is_cover) {
                return a.is_cover ? -1 : 1
              }

              return (a.sort_order || 0) - (b.sort_order || 0)
            })

          let coverUrl = null

          if (publishedMedia.length > 0) {
            const imagePath =
              publishedMedia[0].media_assets.published_storage_path

            const { data } = supabase.storage
              .from(PUBLIC_BUCKET)
              .getPublicUrl(imagePath)

            coverUrl = data.publicUrl
          }

          return {
            ...project,
            coverUrl
          }
        })
        .filter(Boolean)

      if (!cancelled) {
        setAlbumProjects(formattedProjects)
        setLoadingProjects(false)
      }
    }

    loadAlbumProjects()

    return () => {
      cancelled = true
    }
  }, [slug])
  
  const gallery = album?.gallery || []
  const coverUrl =
  dynamicCoverUrl ||
  getMediaUrl(staticAlbum?.cover)

  const previousAlbum =
    albumIndex > 0 ? portfolioData.albums[albumIndex - 1] : null

  const nextAlbum =
    albumIndex < portfolioData.albums.length - 1
      ? portfolioData.albums[albumIndex + 1]
      : null

  // Caricamento copertina aggiornata da Supabase

  useEffect(() => {
    let cancelled = false

    async function loadAlbumCover() {
      setDynamicCoverUrl(null)

      const slotKey = albumCoverSlots[slug]

      if (!slotKey) return

      const { data: slot, error: slotError } = await supabase
        .from('site_media_slots')
        .select('media_asset_id, is_published')
        .eq('slot_key', slotKey)
        .maybeSingle()

      if (
        cancelled ||
        slotError ||
        !slot?.is_published ||
        !slot.media_asset_id
      ) {
        return
      }

      const { data: media, error: mediaError } = await supabase
        .from('media_assets')
        .select('published_storage_path')
        .eq('id', slot.media_asset_id)
        .eq('status', 'published')
        .not('published_storage_path', 'is', null)
        .maybeSingle()

      if (
        cancelled ||
        mediaError ||
        !media?.published_storage_path
      ) {
        return
      }

      const { data } = supabase.storage
        .from(PUBLIC_BUCKET)
        .getPublicUrl(media.published_storage_path)

      if (!cancelled) {
        setDynamicCoverUrl(data.publicUrl)
      }
    }

    loadAlbumCover()

    return () => {
      cancelled = true
    }
  }, [slug])

  // Torna all'inizio della pagina quando cambia album

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    setSelectedImageIndex(null)
    setIsLeaving(false)

    return () => {
      if (transitionTimer.current) {
        window.clearTimeout(transitionTimer.current)
      }
    }
  }, [slug])

  // Transizione tra album

  const changeAlbum = (event, destination) => {
    event.preventDefault()

    if (isLeaving) return

    setIsLeaving(true)

    transitionTimer.current = window.setTimeout(() => {
      navigate(destination)
    }, 450)
  }

  // Apertura e chiusura lightbox

  const closeLightbox = () => {
    setSelectedImageIndex(null)
  }

  const showPreviousImage = () => {
    setSelectedImageIndex(current =>
      current === 0 ? gallery.length - 1 : current - 1
    )
  }

  const showNextImage = () => {
    setSelectedImageIndex(current =>
      current === gallery.length - 1 ? 0 : current + 1
    )
  }

  // Controlli da tastiera

  useEffect(() => {
    const handleKeyDown = event => {
      if (selectedImageIndex === null) return

      if (event.key === 'Escape') {
        closeLightbox()
      }

      if (event.key === 'ArrowLeft' && gallery.length > 1) {
        showPreviousImage()
      }

      if (event.key === 'ArrowRight' && gallery.length > 1) {
        showNextImage()
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [selectedImageIndex, gallery.length])

  // Blocca lo scorrimento quando la lightbox è aperta

  useEffect(() => {
    document.body.style.overflow =
      selectedImageIndex !== null ? 'hidden' : ''

    return () => {
      document.body.style.overflow = ''
    }
  }, [selectedImageIndex])

  if (!album) {
    return (
      <main className="project-not-found">
        <h1>Album not found.</h1>
        <Link to="/">TORNA ALLA HOMEPAGE</Link>
      </main>
    )
  }

  return (
    <main className={`album-page ${isLeaving ? 'is-leaving' : ''}`}>

      <div
        className={`project-transition ${isLeaving ? 'active' : ''}`}
        aria-hidden="true"
      />

      <header className="album-page-navbar">
        <Link to="/" className="album-page-brand">
          MT INDUSTRY
        </Link>

        <Link to="/" className="album-page-back">
          ← PORTFOLIO
        </Link>
      </header>

      <section className="album-page-hero">

        {coverUrl ? (
          <img
            src={coverUrl}
            alt={album.name}
            className="album-page-cover"
          />
        ) : (
          <div className="album-page-cover-placeholder">
            <MediaPlaceholder />
          </div>
        )}

        <div className="album-page-hero-overlay" />

        <div className="album-page-hero-content">
          <p className="album-page-eyebrow">
            {album.category}
          </p>

          <h1>{album.name}</h1>

          <p className="album-page-description">
            {album.description}
          </p>

          <span className="album-page-count">
            {albumProjects.length.toString().padStart(2, '0')} PROJECTS
          </span>
        </div>

      </section>

            <section className="album-page-gallery">

        <div className="album-page-gallery-heading">
          <div>
            <p className="album-page-eyebrow">
              MT INDUSTRY / PORTFOLIO
            </p>
            <h2>Selected <span>Projects.</span></h2>
          </div>

          <p>
            Una raccolta di progetti, immagini,
            prospettive e momenti da esplorare.
          </p>
        </div>

        {loadingProjects ? (
          <div className="album-page-empty">
            <p>CARICAMENTO PROGETTI...</p>
          </div>
        ) : albumProjects.length > 0 ? (

          <div className="album-page-project-grid">

            {albumProjects.map((project, index) => (

              <Link
                to={`/portfolio/${project.slug}`}
                key={project.id}
                className="album-page-project-card"
              >

                <div className="album-page-project-image">

                  {project.coverUrl ? (
                    <img
                      src={project.coverUrl}
                      alt={project.title}
                      loading="lazy"
                    />
                  ) : (
                    <MediaPlaceholder />
                  )}

                  <span className="album-page-item-number">
                    {String(index + 1).padStart(2, '0')}
                  </span>

                </div>

                <div className="album-page-project-info">
                  <p className="album-page-eyebrow">
                    PROJECT / {String(index + 1).padStart(2, '0')}
                  </p>

                  <h3>{project.title}</h3>

                  {project.description && (
                    <p>{project.description}</p>
                  )}
                </div>

              </Link>

            ))}

          </div>

        ) : (
          <div className="album-page-empty">
            <MediaPlaceholder />
          </div>
        )}

      </section>

      <section className="album-page-navigation">

        <div className="album-page-navigation-heading">
          <p className="album-page-eyebrow">
            CONTINUA A ESPLORARE
          </p>
          <h2>Discover <span>More.</span></h2>
        </div>

        <div className="album-page-navigation-links">

          {previousAlbum ? (
            <Link
              to={`/portfolio/${previousAlbum.slug}`}
              onClick={event =>
                changeAlbum(event, `/portfolio/${previousAlbum.slug}`)
              }
              className="album-page-navigation-item"
            >
              <span>← ALBUM PRECEDENTE</span>
              <h3>{previousAlbum.name}</h3>
            </Link>
          ) : (
            <div />
          )}

          {nextAlbum && (
            <Link
              to={`/portfolio/${nextAlbum.slug}`}
              onClick={event =>
                changeAlbum(event, `/portfolio/${nextAlbum.slug}`)
              }
              className="album-page-navigation-item next"
            >
              <span>ALBUM SUCCESSIVO →</span>
              <h3>{nextAlbum.name}</h3>
            </Link>
          )}

        </div>

        <Link to="/" className="album-page-home-link">
          TORNA ALLA HOMEPAGE
        </Link>

      </section>

      {selectedImageIndex !== null && gallery[selectedImageIndex] && (
        <div
          className="album-lightbox"
          onClick={closeLightbox}
          role="dialog"
          aria-modal="true"
          aria-label="Visualizzazione fotografia"
        >
          <button
            type="button"
            className="album-lightbox-close"
            onClick={closeLightbox}
            aria-label="Chiudi"
          >
            ×
          </button>

          {gallery.length > 1 && (
            <button
              type="button"
              className="album-lightbox-arrow previous"
              onClick={event => {
                event.stopPropagation()
                showPreviousImage()
              }}
              aria-label="Fotografia precedente"
            >
              ‹
            </button>
          )}

          <img
            src={getMediaUrl(gallery[selectedImageIndex])}
            alt={`${album.name} - fotografia ${selectedImageIndex + 1}`}
            className="album-lightbox-image"
            onClick={event => event.stopPropagation()}
          />

          {gallery.length > 1 && (
            <button
              type="button"
              className="album-lightbox-arrow next"
              onClick={event => {
                event.stopPropagation()
                showNextImage()
              }}
              aria-label="Fotografia successiva"
            >
              ›
            </button>
          )}

          <span className="album-lightbox-counter">
            {String(selectedImageIndex + 1).padStart(2, '0')}
            {' / '}
            {String(gallery.length).padStart(2, '0')}
          </span>
        </div>
      )}

    </main>
  )
}

export default AlbumPage