
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import '../App.css'

const PUBLIC_BUCKET = 'mt-industry-published'

function getMediaUrl(path) {
  if (!path) return null

  return supabase.storage
    .from(PUBLIC_BUCKET)
    .getPublicUrl(path).data.publicUrl
}

export default function CollaboratorsPage() {
  const { slug } = useParams()

  const [collaborators, setCollaborators] = useState([])
  const [media, setMedia] = useState({})
  const [portfolio, setPortfolio] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [lightboxImage, setLightboxImage] = useState(null)

  useEffect(() => {
    async function loadData() {
      setLoading(true)
      setError('')

      try {
        const { data: profiles, error: profilesError } = await supabase
          .from('collaborators')
          .select('*')
          .eq('status', 'published')
          .order('sort_order', { ascending: true })

        if (profilesError) throw profilesError

        setCollaborators(profiles || [])

        const currentProfile = slug
          ? profiles?.find(profile => profile.slug === slug)
          : null

        if (slug && !currentProfile) {
          setMedia({})
          setPortfolio([])
          return
        }

        let portfolioLinks = []

        if (currentProfile) {
          const { data: links, error: linksError } = await supabase
            .from('collaborator_media')
            .select('media_id, sort_order')
            .eq('collaborator_id', currentProfile.id)
            .order('sort_order', { ascending: true })

          if (linksError) throw linksError

          portfolioLinks = links || []
          setPortfolio(portfolioLinks)
        } else {
          setPortfolio([])
        }

        const mediaIds = new Set()

        profiles?.forEach(profile => {
          if (profile.hero_media_id) mediaIds.add(profile.hero_media_id)
          if (profile.profile_image_1_id) mediaIds.add(profile.profile_image_1_id)
          if (profile.profile_image_2_id) mediaIds.add(profile.profile_image_2_id)
        })

        portfolioLinks.forEach(item => mediaIds.add(item.media_id))

        if (mediaIds.size === 0) {
          setMedia({})
          return
        }

        const { data: mediaItems, error: mediaError } = await supabase
          .from('media_assets')
          .select('id, media_type, published_storage_path, published_mime_type')
          .in('id', [...mediaIds])
          .eq('status', 'published')

        if (mediaError) throw mediaError

        const mediaMap = {}

        mediaItems?.forEach(item => {
          if (!item.published_storage_path) return

          mediaMap[item.id] = {
            ...item,
            url: getMediaUrl(item.published_storage_path)
          }
        })

        setMedia(mediaMap)
      } catch (err) {
        console.error('Errore caricamento collaboratori:', err)
        setError('Non è stato possibile caricare i contenuti.')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [slug])

  const currentProfile = collaborators.find(
    profile => profile.slug === slug
  )

  function getHeroImage(profile) {
    return profile.hero_media_id
      ? media[profile.hero_media_id]?.url
      : null
  }

  function getProfileImages(profile) {
    return [
      profile.profile_image_1_id,
      profile.profile_image_2_id
    ]
      .filter(Boolean)
      .map(id => media[id]?.url)
      .filter(Boolean)
  }

  // Chiusura con il tasto ESC
  useEffect(() => {
    if (!lightboxImage) return

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setLightboxImage(null)
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [lightboxImage])

  if (loading) {
    return (
      <main className="collaborators-page">
        <p className="collaborators-loading">LOADING</p>
      </main>
    )
  }

  if (error) {
    return (
      <main className="collaborators-page">
        <p className="collaborators-message">{error}</p>
      </main>
    )
  }

  return (
    <main className="collaborators-page">

      <header className="navbar studio-navbar">
        <Link to="/" className="brand">MT INDUSTRY</Link>

        <nav>
          <Link to="/#portfolio">Portfolio</Link>
          <Link to="/studio">Studio</Link>
          <Link to="/collaboratori">Collaborators</Link>
          <Link to="/clienti">Clients</Link>
          <Link to="/contatti">Contatti</Link>
          <Link to="/lavora-con-noi">Lavora con noi</Link>
        </nav>
      </header>

      {!slug ? (
        <>
          <section className="collaborators-hero cinematic-reveal">
            <p className="studio-eyebrow">MT INDUSTRY / PEOPLE</p>
            <h1>Our <span>Collaborators.</span></h1>
            <p>The people behind every project.</p>
          </section>

          <section className="collaborators-list">
            {collaborators.length === 0 ? (
              <p className="collaborators-message">
                I collaboratori saranno disponibili prossimamente.
              </p>
            ) : (
              <div className="collaborators-grid cinematic-grid">
                {collaborators.map(profile => (
                 <div
  className="collaborator-card cinematic-card"
  key={profile.id}
  style={{ '--card-index': collaborators.indexOf(profile) }}
>
                    <Link
  to={`/collaboratori/${profile.slug}`}
  className="collaborator-card-image"
  aria-label={`Apri il portfolio di ${profile.name}`}
>
  {getHeroImage(profile) && (
    <img
      className="collaborator-card-hero"
      src={getHeroImage(profile)}
      alt={profile.name}
    />
  )}
                      <div className="collaborator-card-profiles">
                        {getProfileImages(profile).map((url, index) => (
                          <img
                            key={index}
                            src={url}
                            alt={`${profile.name} profile ${index + 1}`}
                          />
                        ))}
                      </div>
                    </Link>

                    <Link
                      to={`/collaboratori/${profile.slug}`}
                      className="collaborator-card-info"
                    >
                      <h2>{profile.name}</h2>
                      <p>{profile.bio}</p>
                      <span>VIEW PROFILE ↗</span>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      ) : !currentProfile ? (
        <section className="collaborator-detail">
          <h1>Profile not found.</h1>
          <Link to="/collaboratori">← All collaborators</Link>
        </section>
      ) : (
        <>
          <section className="collaborator-detail cinematic-collaborator-detail">
            <Link to="/collaboratori" className="collaborator-back">
              ← ALL COLLABORATORS
            </Link>

            <div className="collaborator-detail-hero cinematic-detail-hero">
              <div className="collaborator-detail-image cinematic-detail-image">
                {getHeroImage(currentProfile) && (
                  <img
                    src={getHeroImage(currentProfile)}
                    alt={currentProfile.name}
                  />
                )}

                <div className="collaborator-detail-profiles">
                  {getProfileImages(currentProfile).map((url, index) => (
                    <img
                      key={index}
                      src={url}
                      alt={`${currentProfile.name} profile ${index + 1}`}
                    />
                  ))}
                </div>
              </div>

              <div className="collaborator-detail-info cinematic-detail-info">
                <p className="studio-eyebrow">MT INDUSTRY / COLLABORATOR</p>
                <h1>{currentProfile.name}</h1>

                <p className="collaborator-detail-bio">
                  {currentProfile.bio}
                </p>

                <div className="collaborator-detail-about">
                  {currentProfile.about}
                </div>
              </div>
            </div>
          </section>

          {portfolio.length > 0 && (
            <section className="collaborator-portfolio cinematic-collaborator-portfolio">
              <div className="studio-section-label">
                <span>01</span>
                <p>SELECTED WORK</p>
              </div>

              <div className="collaborator-portfolio-grid cinematic-collaborator-grid">
                {portfolio.map(item => {
                  const asset = media[item.media_id]

                  if (!asset) return null

                  return (
                    <div
                      className="collaborator-portfolio-item cinematic-collaborator-item"
                      key={item.media_id}
                    >
                      {asset.media_type === 'video' ? (
                        <video
                          src={asset.url}
                          controls
                          playsInline
                        />
                      ) : (
                        <img
                          src={asset.url}
                          alt={currentProfile.name}
                          loading="lazy"
                          className="portfolio-zoomable"
                          onClick={() => setLightboxImage({
                            url: asset.url,
                            alt: currentProfile.name
                          })}
                        />
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          )}
        </>
      )}

      <footer className="studio-footer">
        <Link to="/" className="brand">MT INDUSTRY</Link>
        <p>© 2026 MT INDUSTRY. ALL RIGHTS RESERVED.</p>
      </footer>

      {lightboxImage && (
        <div
          className="image-lightbox"
          onClick={() => setLightboxImage(null)}
        >
          <button
            className="image-lightbox-close"
            onClick={() => setLightboxImage(null)}
            aria-label="Chiudi immagine"
          >
            ×
          </button>

          <img
            src={lightboxImage.url}
            alt={lightboxImage.alt}
            onClick={event => event.stopPropagation()}
          />
        </div>
      )}

    </main>
  )
}
