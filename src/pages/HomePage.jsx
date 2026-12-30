
import { useNavigate, Link } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { portfolioData } from '../data/portfolioData'
import { supabase } from '../lib/supabase'
import logo from '../assets/logo-mt-industry-uniform.png'
import '../App.css'

const PUBLIC_BUCKET = 'mt-industry-published'

function MediaLoader() {
  return (
    <div className="media-loading">
      <div className="media-loading-spinner" />
      <span>MT INDUSTRY</span>
      <p>LOADING VISUAL CONTENT</p>
    </div>
  )
}

function HomePage({
  previewMode = false,
  mediaOverrides = {},
  onEditSlot
}) {
  const navigate = useNavigate()

  const [isLeaving, setIsLeaving] = useState(false)
  const [publishedMedia, setPublishedMedia] = useState({})
  const [isMediaLoading, setIsMediaLoading] = useState(!previewMode)

  // Caricamento contenuti pubblicati da Supabase
  useEffect(() => {
    if (previewMode) {
      setIsMediaLoading(false)
      return
    }

    let isActive = true

    async function loadPublishedMedia() {
      try {
        const { data: slots, error: slotsError } = await supabase
          .from('site_media_slots')
          .select(`
            slot_key,
            media_asset_id,
            project_id,
            is_published,
            crop_x,
            crop_y,
            crop_zoom,
            crop_aspect_ratio
          `)
          .eq('is_published', true)

        if (slotsError) {
          console.error('Errore caricamento slot Homepage:', slotsError)
          return
        }

        const activeSlots = (slots || []).filter(
          slot => slot.media_asset_id
        )

        if (activeSlots.length === 0) {
          if (isActive) setPublishedMedia({})
          return
        }

        const mediaIds = activeSlots.map(
          slot => slot.media_asset_id
        )

        const { data: assets, error: assetsError } = await supabase
          .from('media_assets')
          .select(`
            id,
            published_storage_path,
            published_mime_type,
            media_type
          `)
          .in('id', mediaIds)
          .eq('status', 'published')

        if (assetsError) {
          console.error('Errore caricamento media Homepage:', assetsError)
          return
        }

        const projectIds = [
          ...new Set(
            activeSlots
              .map(slot => slot.project_id)
              .filter(Boolean)
          )
        ]

        let linkedProjects = []

        if (projectIds.length > 0) {
          const { data: projectData, error: projectError } =
            await supabase
              .from('projects')
              .select('id, slug, status')
              .in('id', projectIds)
              .eq('status', 'published')

          if (projectError) {
            console.error(
              'Errore caricamento progetti Selected Works:',
              projectError
            )
          } else {
            linkedProjects = projectData || []
          }
        }

        const mediaMap = {}

        activeSlots.forEach(slot => {
          const asset = (assets || []).find(
            item => item.id === slot.media_asset_id
          )

          if (!asset || !asset.published_storage_path) return

          const { data } = supabase.storage
            .from(PUBLIC_BUCKET)
            .getPublicUrl(asset.published_storage_path)

          const project = linkedProjects.find(
            item => item.id === slot.project_id
          )

          mediaMap[slot.slot_key] = {
            url: data.publicUrl,
            mimeType: asset.published_mime_type,
            mediaType: asset.media_type,
            projectSlug: project?.slug || null,
            crop_x: slot.crop_x ?? 50,
            crop_y: slot.crop_y ?? 50,
            crop_zoom: slot.crop_zoom ?? 1,
            crop_aspect_ratio: slot.crop_aspect_ratio || '16:9'
          }
        })

        if (isActive) {
          setPublishedMedia(mediaMap)
        }
      } catch (error) {
        console.error('Errore imprevisto caricamento Homepage:', error)
      } finally {
        if (isActive) {
          setIsMediaLoading(false)
        }
      }
    }

    loadPublishedMedia()

    return () => {
      isActive = false
    }
  }, [previewMode])

  // Le modifiche temporanee dell'editor hanno precedenza
  const getMediaUrl = (slot, fallback) => {
    if (!previewMode && isMediaLoading) return null

    return mediaOverrides[slot] ??
      publishedMedia[slot]?.url ??
      fallback
  }

  const featuredVideo = {
    ...portfolioData.featuredVideo,
    mediaUrl: getMediaUrl(
      'homepage_featured_video',
      portfolioData.featuredVideo.mediaUrl
    )
  }

  const selectedPhotos = portfolioData.selectedPhotos.map(
    (photo, index) => {
      const slotKey = `homepage_selected_photo_${index + 1}`
      const slotData = publishedMedia[slotKey]

      return {
        ...photo,
        mediaUrl: getMediaUrl(slotKey, photo.mediaUrl),
        projectSlug: slotData?.projectSlug || null,
        crop_x: slotData?.crop_x ?? 50,
        crop_y: slotData?.crop_y ?? 50,
        crop_zoom: slotData?.crop_zoom ?? 1
      }
    }
  )

  const albumKeys = [
    'homepage_album_cover_concerti',
    'homepage_album_cover_automobili',
    'homepage_album_cover_paesaggi',
    'homepage_album_cover_ritratti',
    'homepage_album_cover_eventi'
  ]

  const albums = portfolioData.albums.map((album, index) => ({
    ...album,
    cover: getMediaUrl(albumKeys[index], album.cover),
    editorSlot: albumKeys[index]
  }))

  // Scroll automatico alla sezione Lavora con noi
  useEffect(() => {
    if (previewMode) return

    if (window.location.hash === '#lavora-con-noi') {
      const timer = window.setTimeout(() => {
        document.getElementById('lavora-con-noi')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        })
      }, 300)

      return () => window.clearTimeout(timer)
    }
  }, [previewMode])

  const handleProjectOpen = (event, slug) => {
    event.preventDefault()

    if (previewMode || isLeaving) return

    setIsLeaving(true)

    window.setTimeout(() => {
      navigate(`/portfolio/${slug}`)
    }, 450)
  }

  const handleEdit = (event, slot) => {
    event.preventDefault()
    event.stopPropagation()

    if (previewMode && onEditSlot) {
      onEditSlot(slot)
    }
  }

  const editButton = (slot) => (
    previewMode ? (
      <button
        type="button"
        className="homepage-edit-overlay"
        onClick={(event) => handleEdit(event, slot)}
      >
        MODIFICA
      </button>
    ) : null
  )

  const preventPreviewNavigation = (event) => {
    if (previewMode) event.preventDefault()
  }

  return (
    <div className={`site ${isLeaving ? 'is-leaving' : 'home-page-enter'} ${previewMode ? 'homepage-preview-mode' : ''}`}>

      {!previewMode && (
        <div
          className={`home-transition ${isLeaving ? 'active' : ''}`}
          aria-hidden="true"
        />
      )}

      <header className="navbar">
        <Link to="/" className="brand" onClick={preventPreviewNavigation}>
          MT INDUSTRY
        </Link>

        <nav>
          <Link to="/#portfolio" onClick={preventPreviewNavigation}>Portfolio</Link>
          <Link to="/studio" onClick={preventPreviewNavigation}>Studio</Link>
          <Link to="/collaboratori" onClick={preventPreviewNavigation}>Collaborators</Link>
          <Link to="/clienti" onClick={preventPreviewNavigation}>Clients</Link>
          <Link to="/contatti" onClick={preventPreviewNavigation}>Contatti</Link>
          <Link to="/lavora-con-noi" onClick={preventPreviewNavigation}>Lavora con noi</Link>
        </nav>
      </header>

      <main>

        <section className="hero" id="home">
          <img
            src={logo}
            alt="MT Industry"
            className="hero-logo"
          />

          <p className="hero-category">
            PHOTOGRAPHY · VIDEOGRAPHY
          </p>

          <h1>Visual storytelling.</h1>

          <p className="hero-description">
            Raccontiamo storie attraverso immagini e video,
            trasformando momenti ed emozioni in esperienze visive.
          </p>

          <a
            href="#portfolio"
            className="hero-button"
            onClick={preventPreviewNavigation}
          >
            SCOPRI IL PORTFOLIO
          </a>
        </section>

        <section className="portfolio" id="portfolio">

          <div className="portfolio-heading">
            <p className="portfolio-eyebrow">MT INDUSTRY</p>

            <h2>
              Selected <span>Works.</span>
            </h2>

            <p className="portfolio-intro">
              Una selezione dei nostri progetti fotografici
              e audiovisivi.
            </p>
          </div>

          <div className="portfolio-featured">
            <div className="homepage-editable-media">

              {featuredVideo.mediaUrl ? (
                <div className="media-placeholder featured-placeholder featured-video-container">
                  <video
                    className="featured-video"
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    aria-label={featuredVideo.title}
                  >
                    <source src={featuredVideo.mediaUrl} />
                    Il tuo browser non supporta la riproduzione video.
                  </video>
                </div>
              ) : isMediaLoading && !previewMode ? (
                <div className="media-placeholder featured-placeholder">
                  <MediaLoader />
                </div>
              ) : (
                <div className="media-placeholder featured-placeholder">
                  <span className="placeholder-label">VIDEO PRINCIPALE</span>
                  <p className="placeholder-description">
                    {featuredVideo.description}
                  </p>
                </div>
              )}

              {editButton('homepage_featured_video')}
            </div>
          </div>

          <div className="portfolio-selection">
            <div className="selection-heading">
              <p>FOTOGRAFIE SELEZIONATE</p>
              <span>Selected photography</span>
            </div>

            <div className="selection-grid">
              {selectedPhotos.map((photo, index) => {
                const slot = `homepage_selected_photo_${index + 1}`

                const imageContent = (
                  <>
                    {photo.mediaUrl ? (
                      <img
                        src={photo.mediaUrl}
                        alt={photo.title}
                        loading="lazy"
                        style={{
                          objectPosition: `${photo.crop_x}% ${photo.crop_y}%`,
                          transform: `scale(${photo.crop_zoom})`,
                          transformOrigin: `${photo.crop_x}% ${photo.crop_y}%`
                        }}
                      />
                    ) : isMediaLoading && !previewMode ? (
                      <MediaLoader />
                    ) : null}

                    <div className="selection-overlay">
                      <span className="selection-number">
                        {photo.projectSlug
                          ? `PROJECT 0${index + 1}`
                          : `SELECTED WORK 0${index + 1}`}
                      </span>

                      <h3>{photo.title}</h3>

                      {photo.projectSlug && (
                        <span className="selection-explore">
                          EXPLORE PROJECT ↗
                        </span>
                      )}
                    </div>
                  </>
                )

                return (
                  <div className="homepage-editable-media" key={photo.id}>
                    {photo.projectSlug ? (
                      <Link
                        to={`/portfolio/${photo.projectSlug}`}
                        onClick={(event) =>
                          handleProjectOpen(event, photo.projectSlug)
                        }
                        className={`media-placeholder selection-image selection-image-${index + 1}`}
                      >
                        {imageContent}
                      </Link>
                    ) : (
                      <div
                        className={`media-placeholder selection-image selection-image-${index + 1}`}
                      >
                        {imageContent}
                      </div>
                    )}

                    {editButton(slot)}
                  </div>
                )
              })}
            </div>
          </div>

          <div className="portfolio-albums">
            <p className="portfolio-eyebrow">ESPLORA I NOSTRI LAVORI</p>

            <h2>
              Discover <span>More.</span>
            </h2>

            <p>
              Ogni progetto racconta una storia diversa.
              Esplora le nostre raccolte fotografiche.
            </p>

            <div className="album-grid">
              {albums.map((album) => (
                <div className="homepage-editable-media" key={album.id}>
                  <Link
                    to={`/portfolio/${album.slug}`}
                    className="album-placeholder"
                    onClick={(event) =>
                      handleProjectOpen(event, album.slug)
                    }
                  >
                    {album.cover ? (
                      <img
                        src={album.cover}
                        alt={`Copertina ${album.name}`}
                        loading="lazy"
                      />
                    ) : isMediaLoading && !previewMode ? (
                      <MediaLoader />
                    ) : null}

                    <span>MT INDUSTRY</span>
                    <h3>{album.name}</h3>
                  </Link>

                  {editButton(album.editorSlot)}
                </div>
              ))}
            </div>
          </div>

        </section>
      </main>
    </div>
  )
}

export default HomePage
