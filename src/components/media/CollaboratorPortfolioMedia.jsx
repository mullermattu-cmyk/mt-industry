
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

const PRIVATE_BUCKET = 'mt-industry-media'

export default function CollaboratorPortfolioMedia({ collaboratorId }) {
  const [items, setItems] = useState([])
  const [media, setMedia] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')

  async function loadPortfolio() {
    if (!collaboratorId) return

    setLoading(true)
    setError('')

    try {
      // Recupera i contenuti già associati al collaboratore.
      const { data: links, error: linksError } = await supabase
        .from('collaborator_media')
        .select('id, media_id, sort_order')
        .eq('collaborator_id', collaboratorId)
        .order('sort_order', { ascending: true })

      if (linksError) throw linksError

      // Recupera TUTTO l'archivio media, non soltanto i file associati.
      const { data: assets, error: assetsError } = await supabase
        .from('media_assets')
        .select(`
          id,
          original_filename,
          media_type,
          mime_type,
          storage_path,
          optimized_storage_path,
          status,
          created_at
        `)
        .order('created_at', { ascending: false })

      if (assetsError) throw assetsError

      const allMedia = assets || []
      const mediaMap = new Map(allMedia.map(asset => [asset.id, asset]))

      const portfolioItems = (links || [])
        .map(link => ({
          ...link,
          asset: mediaMap.get(link.media_id)
        }))
        .filter(item => item.asset)

      // Genera anteprime per tutti i file dell'archivio.
      const mediaWithUrls = await Promise.all(
        allMedia.map(async asset => {
          const previewPath =
            asset.media_type === 'video'
              ? asset.storage_path
              : asset.optimized_storage_path || asset.storage_path

          const { data, error: urlError } = await supabase.storage
            .from(PRIVATE_BUCKET)
            .createSignedUrl(previewPath, 3600)

          return {
            ...asset,
            previewUrl: urlError ? null : data?.signedUrl
          }
        })
      )

      setItems(portfolioItems)
      setMedia(mediaWithUrls)
    } catch (err) {
      console.error('Errore caricamento portfolio:', err)
      setError('Impossibile caricare i contenuti. Riprova.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPortfolio()
  }, [collaboratorId])

  async function linkMediaToPortfolio(mediaId) {
    const alreadyExists = items.some(item => item.media_id === mediaId)

    if (alreadyExists) return

    const nextOrder = items.length
      ? Math.max(...items.map(item => item.sort_order || 0)) + 1
      : 0

    const { error: insertError } = await supabase
      .from('collaborator_media')
      .insert({
        collaborator_id: collaboratorId,
        media_id: mediaId,
        sort_order: nextOrder
      })

    if (insertError) throw insertError

    await loadPortfolio()
  }

  async function addToPortfolio(mediaId) {
    try {
      setBusyId(mediaId)
      setError('')
      await linkMediaToPortfolio(mediaId)
    } catch (err) {
      console.error('Errore aggiunta contenuto:', err)
      setError('Non è stato possibile aggiungere il contenuto.')
    } finally {
      setBusyId(null)
    }
  }

  async function uploadFile(event) {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) return

    const isVideo = file.type.startsWith('video/')
    const isImage = file.type.startsWith('image/')

    if (!isVideo && !isImage) {
      setError('Puoi caricare soltanto immagini o video.')
      return
    }

    setUploading(true)
    setError('')

    const fileExtension = file.name.split('.').pop()?.toLowerCase() || 'file'
    const uniqueName = `${crypto.randomUUID()}.${fileExtension}`
    const originalPath = `collaborators/${collaboratorId}/${uniqueName}`

    let optimizedPath = null
    let uploadedOriginal = false
    let assetCreated = false

    try {
      const { error: uploadError } = await supabase.storage
        .from(PRIVATE_BUCKET)
        .upload(originalPath, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type
        })

      if (uploadError) throw uploadError
      uploadedOriginal = true

      let optimizedBlob = null

      if (isImage) {
        const imageBitmap = await createImageBitmap(file)
        const maxDimension = 2560
        const scale = Math.min(
          1,
          maxDimension / Math.max(imageBitmap.width, imageBitmap.height)
        )

        const canvas = document.createElement('canvas')
        canvas.width = Math.round(imageBitmap.width * scale)
        canvas.height = Math.round(imageBitmap.height * scale)

        const context = canvas.getContext('2d')
        context.drawImage(imageBitmap, 0, 0, canvas.width, canvas.height)
        imageBitmap.close()

        optimizedBlob = await new Promise(resolve =>
          canvas.toBlob(resolve, 'image/webp', 0.85)
        )

        if (!optimizedBlob) {
          throw new Error('Impossibile ottimizzare l’immagine.')
        }

        optimizedPath = `collaborators/${collaboratorId}/${crypto.randomUUID()}.webp`

        const { error: optimizedError } = await supabase.storage
          .from(PRIVATE_BUCKET)
          .upload(optimizedPath, optimizedBlob, {
            cacheControl: '3600',
            upsert: false,
            contentType: 'image/webp'
          })

        if (optimizedError) throw optimizedError
      }

      const { data: asset, error: insertError } = await supabase
        .from('media_assets')
        .insert({
          original_filename: file.name,
          media_type: isVideo ? 'video' : 'image',
          mime_type: file.type,
          size_bytes: file.size,
          storage_path: originalPath,
          optimized_storage_path: optimizedPath,
          optimized_mime_type: optimizedBlob ? 'image/webp' : null,
          optimized_size_bytes: optimizedBlob?.size || null,
          status: 'draft'
        })
        .select('id')
        .single()

      if (insertError) throw insertError
      assetCreated = true

      await linkMediaToPortfolio(asset.id)
    } catch (err) {
      console.error('Errore caricamento file:', err)

      if (!assetCreated) {
        const pathsToRemove = [
          ...(uploadedOriginal ? [originalPath] : []),
          ...(optimizedPath ? [optimizedPath] : [])
        ]

        if (pathsToRemove.length) {
          await supabase.storage
            .from(PRIVATE_BUCKET)
            .remove(pathsToRemove)
        }
      }

      setError('Caricamento non riuscito. Controlla il file e riprova.')
    } finally {
      setUploading(false)
    }
  }

  async function removeFromPortfolio(linkId) {
    if (!window.confirm('Rimuovere questo contenuto dal portfolio?')) return

    try {
      setBusyId(linkId)
      setError('')

      const { error: deleteError } = await supabase
        .from('collaborator_media')
        .delete()
        .eq('id', linkId)

      if (deleteError) throw deleteError

      await loadPortfolio()
    } catch (err) {
      console.error('Errore rimozione contenuto:', err)
      setError('Non è stato possibile rimuovere il contenuto.')
    } finally {
      setBusyId(null)
    }
  }

  async function moveItem(index, direction) {
    const newIndex = index + direction

    if (newIndex < 0 || newIndex >= items.length) return

    const reordered = [...items]
    ;[reordered[index], reordered[newIndex]] = [
      reordered[newIndex],
      reordered[index]
    ]

    try {
      setError('')

      const updates = reordered.map((item, position) =>
        supabase
          .from('collaborator_media')
          .update({ sort_order: position })
          .eq('id', item.id)
      )

      const results = await Promise.all(updates)
      const failed = results.find(result => result.error)

      if (failed) throw failed.error

      await loadPortfolio()
    } catch (err) {
      console.error('Errore riordinamento:', err)
      setError('Non è stato possibile modificare l’ordine.')
    }
  }

  const linkedIds = new Set(items.map(item => item.media_id))

  function renderPreview(asset) {
    if (!asset.previewUrl) {
      return <div className="portfolio-media-placeholder">Anteprima non disponibile</div>
    }

    if (asset.media_type === 'video') {
      return (
        <video
          src={asset.previewUrl}
          muted
          playsInline
          preload="metadata"
        />
      )
    }

    return <img src={asset.previewUrl} alt={asset.original_filename} />
  }

  return (
    <section className="collaborator-portfolio-media">
      <h3>PORTFOLIO PERSONALE</h3>

      <div className="portfolio-upload">
        <label htmlFor="collaborator-portfolio-upload">
          {uploading ? 'CARICAMENTO IN CORSO...' : 'CARICA FOTO O VIDEO DAL COMPUTER'}
        </label>

        <input
          id="collaborator-portfolio-upload"
          type="file"
          accept="image/*,video/*"
          onChange={uploadFile}
          disabled={uploading}
        />
      </div>

      {error && <p className="portfolio-error">{error}</p>}

      <div className="portfolio-section">
        <h4>CONTENUTI PRESENTI</h4>

        {loading ? (
          <p>Caricamento...</p>
        ) : items.length === 0 ? (
          <p>Nessun contenuto associato a questo collaboratore.</p>
        ) : (
          <div className="portfolio-media-grid">
            {items.map((item, index) => (
              <div className="portfolio-media-card" key={item.id}>
                <div className="portfolio-media-preview">
                  {renderPreview(
                    media.find(asset => asset.id === item.media_id) || item.asset
                  )}
                </div>

                <p>{item.asset.original_filename}</p>

                <div className="portfolio-media-actions">
                  <button
                    type="button"
                    onClick={() => moveItem(index, -1)}
                    disabled={index === 0 || busyId !== null}
                  >
                    ↑
                  </button>

                  <button
                    type="button"
                    onClick={() => moveItem(index, 1)}
                    disabled={index === items.length - 1 || busyId !== null}
                  >
                    ↓
                  </button>

                  <button
                    type="button"
                    onClick={() => removeFromPortfolio(item.id)}
                    disabled={busyId !== null}
                  >
                    Rimuovi
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="portfolio-section">
        <h4>AGGIUNGI DALL'ARCHIVIO</h4>

        {loading ? (
          <p>Caricamento archivio...</p>
        ) : media.length === 0 ? (
          <p>L'archivio media è vuoto.</p>
        ) : (
          <div className="portfolio-media-grid">
            {media.map(asset => {
              const alreadyLinked = linkedIds.has(asset.id)

              return (
                <div className="portfolio-media-card" key={asset.id}>
                  <div className="portfolio-media-preview">
                    {renderPreview(asset)}
                  </div>

                  <p>{asset.original_filename}</p>

                  <button
                    type="button"
                    onClick={() => addToPortfolio(asset.id)}
                    disabled={alreadyLinked || busyId !== null}
                  >
                    {alreadyLinked
                      ? 'Già presente'
                      : busyId === asset.id
                        ? 'Aggiunta...'
                        : 'Aggiungi al portfolio'}
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
