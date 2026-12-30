
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

const PRIVATE_BUCKET = 'mt-industry-media'

const DEFAULT_CROP = {
  crop_x: 50,
  crop_y: 50,
  crop_zoom: 1,
  crop_aspect_ratio: '16:9'
}

function optimizeImage(file) {
  return new Promise(async (resolve, reject) => {
    try {
      const bitmap = await createImageBitmap(file)

      const maxDimension = 2560
      const scale = Math.min(
        1,
        maxDimension / Math.max(bitmap.width, bitmap.height)
      )

      const canvas = document.createElement('canvas')
      canvas.width = Math.round(bitmap.width * scale)
      canvas.height = Math.round(bitmap.height * scale)

      const context = canvas.getContext('2d')

      if (!context) {
        bitmap.close()
        reject(new Error('Impossibile elaborare la fotografia.'))
        return
      }

      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      bitmap.close()

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Creazione della copia WebP non riuscita.'))
            return
          }

          resolve({
            blob,
            width: canvas.width,
            height: canvas.height
          })
        },
        'image/webp',
        0.85
      )
    } catch {
      reject(new Error('Impossibile ottimizzare questa fotografia.'))
    }
  })
}

export default function MediaUploader({ projectId, onUploaded }) {
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)

  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [mediaItems, setMediaItems] = useState([])
  const [archiveItems, setArchiveItems] = useState([])

  const [loadingMedia, setLoadingMedia] = useState(true)
  const [loadingArchive, setLoadingArchive] = useState(true)

  const [previewUrls, setPreviewUrls] = useState({})
  const [archivePreviewUrls, setArchivePreviewUrls] = useState({})

  const [linkingId, setLinkingId] = useState(null)
  const [removingId, setRemovingId] = useState(null)
  const [heroSavingId, setHeroSavingId] = useState(null)
  const [cropSavingId, setCropSavingId] = useState(null)

  const [cropDrafts, setCropDrafts] = useState({})

  // Crea le anteprime dei file presenti nell'archivio.
  const createPreviewUrls = async (assets) => {
    const urls = {}

    for (const asset of assets) {
      if (!asset) continue

      const storagePath =
        asset.optimized_storage_path || asset.storage_path

      if (!storagePath) continue

      const bucket = asset.bucket_id || PRIVATE_BUCKET

      const { data, error } = await supabase.storage
        .from(bucket)
        .createSignedUrl(storagePath, 3600)

      if (!error && data?.signedUrl) {
        urls[asset.id] = data.signedUrl
      }
    }

    return urls
  }

  // Carica i contenuti collegati al progetto e l'archivio.
  const loadMedia = async () => {
    if (!projectId) return

    setLoadingMedia(true)
    setLoadingArchive(true)
    setError('')

    const { data: linksData, error: linksError } = await supabase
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
        media_assets (
          id,
          bucket_id,
          storage_path,
          original_filename,
          media_type,
          status,
          optimized_storage_path,
          optimized_mime_type,
          size_bytes,
          optimized_size_bytes
        )
      `)
      .eq('project_id', projectId)
      .order('sort_order', { ascending: true })

    if (linksError) {
      setError(linksError.message)
      setLoadingMedia(false)
      setLoadingArchive(false)
      return
    }

    const linkedItems = linksData || []

    setMediaItems(linkedItems)

    const linkedAssets = linkedItems
      .map((item) => item.media_assets)
      .filter(Boolean)

    const linkedUrls = await createPreviewUrls(linkedAssets)

    setPreviewUrls(linkedUrls)
    setLoadingMedia(false)

    const { data: archiveData, error: archiveError } = await supabase
      .from('media_assets')
      .select(`
        id,
        bucket_id,
        storage_path,
        original_filename,
        mime_type,
        media_type,
        status,
        optimized_storage_path,
        optimized_mime_type,
        size_bytes,
        optimized_size_bytes,
        created_at
      `)
      .eq('bucket_id', PRIVATE_BUCKET)
      .in('media_type', ['photo', 'video'])
      .order('created_at', { ascending: false })

    if (archiveError) {
      setError(archiveError.message)
      setLoadingArchive(false)
      return
    }

    const assets = archiveData || []

    setArchiveItems(assets)

    const archiveUrls = await createPreviewUrls(assets)

    setArchivePreviewUrls(archiveUrls)
    setLoadingArchive(false)
  }

  useEffect(() => {
    loadMedia()
  }, [projectId])

  // Carica un nuovo file nell'archivio.
  const handleUpload = async () => {
    if (!file) {
      setError('Seleziona un file.')
      return
    }

    setUploading(true)
    setError('')
    setMessage('')

    const uploadedPaths = []

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser()

      if (authError) throw authError

      const user = authData.user

      if (!user) {
        throw new Error('Devi effettuare nuovamente il login.')
      }

      const assetId = crypto.randomUUID()
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')

      const originalPath =
        `${user.id}/${assetId}/original-${safeName}`

      const mediaType = file.type.startsWith('image/')
        ? 'photo'
        : file.type.startsWith('video/')
          ? 'video'
          : null

      if (!mediaType) {
        throw new Error('Formato non supportato.')
      }

      const { error: originalError } = await supabase.storage
        .from(PRIVATE_BUCKET)
        .upload(originalPath, file, {
          contentType: file.type,
          upsert: false
        })

      if (originalError) throw originalError

      uploadedPaths.push(originalPath)

      let optimizedPath = null
      let optimizedMimeType = null
      let optimizedSizeBytes = null
      let width = null
      let height = null

      if (mediaType === 'photo') {
        const optimized = await optimizeImage(file)

        optimizedPath = `${user.id}/${assetId}/optimized.webp`
        optimizedMimeType = 'image/webp'
        optimizedSizeBytes = optimized.blob.size
        width = optimized.width
        height = optimized.height

        const { error: optimizedError } = await supabase.storage
          .from(PRIVATE_BUCKET)
          .upload(optimizedPath, optimized.blob, {
            contentType: optimizedMimeType,
            upsert: false
          })

        if (optimizedError) throw optimizedError

        uploadedPaths.push(optimizedPath)
      }

      const { data: asset, error: databaseError } = await supabase
        .from('media_assets')
        .insert({
          id: assetId,
          bucket_id: PRIVATE_BUCKET,
          storage_path: originalPath,
          original_filename: file.name,
          mime_type: file.type,
          media_type: mediaType,
          size_bytes: file.size,
          width,
          height,
          status: 'draft',
          uploaded_by: user.id,
          optimized_storage_path: optimizedPath,
          optimized_mime_type: optimizedMimeType,
          optimized_size_bytes: optimizedSizeBytes
        })
        .select()
        .single()

      if (databaseError) throw databaseError

      if (projectId) {
        const { error: linkError } = await supabase
          .from('project_media')
          .insert({
            project_id: projectId,
            media_asset_id: asset.id,
            sort_order: mediaItems.length,
            ...DEFAULT_CROP,
            is_cover: false
          })

        if (linkError) {
          await supabase
            .from('media_assets')
            .delete()
            .eq('id', asset.id)

          throw linkError
        }
      }

      setMessage(
        projectId
          ? 'Media caricato e aggiunto al progetto.'
          : 'Media caricato correttamente nell’archivio.'
      )

      setFile(null)

      const input = document.getElementById('media-upload-input')
      if (input) input.value = ''

      if (onUploaded) onUploaded(asset)

      await loadMedia()

    } catch (err) {
      if (uploadedPaths.length > 0) {
        await supabase.storage
          .from(PRIVATE_BUCKET)
          .remove(uploadedPaths)
      }

      setError(err.message || 'Errore durante il caricamento.')
    } finally {
      setUploading(false)
    }
  }

  // Aggiunge un file già presente nell'archivio.
  // Lo stesso file può essere aggiunto più volte.
  const handleAddExisting = async (asset) => {
    if (!projectId || !asset) return

    setLinkingId(asset.id)
    setError('')
    setMessage('')

    const { error: linkError } = await supabase
      .from('project_media')
      .insert({
        project_id: projectId,
        media_asset_id: asset.id,
        sort_order: mediaItems.length,
        ...DEFAULT_CROP,
        is_cover: false
      })

    if (linkError) {
      setError(linkError.message)
    } else {
      setMessage(
        `${asset.original_filename} aggiunto al progetto.`
      )

      await loadMedia()
    }

    setLinkingId(null)
  }

  // Rimuove soltanto il collegamento, non il file dall'archivio.
  const handleRemoveFromProject = async (item) => {
    setRemovingId(item.id)
    setError('')
    setMessage('')

    const { error: deleteError } = await supabase
      .from('project_media')
      .delete()
      .eq('id', item.id)

    if (deleteError) {
      setError(deleteError.message)
    } else {
      setMessage('Media rimosso dal progetto. Il file resta nell’archivio.')
      await loadMedia()
    }

    setRemovingId(null)
  }

  // Sceglie quale elemento del progetto è la Hero.
  const handleSetHero = async (item) => {
    if (!projectId || item.is_cover) return

    setHeroSavingId(item.id)
    setError('')
    setMessage('')

    // Prima rimuove la Hero precedente.
    const { error: resetError } = await supabase
      .from('project_media')
      .update({ is_cover: false })
      .eq('project_id', projectId)
      .eq('is_cover', true)

    if (resetError) {
      setError(resetError.message)
      setHeroSavingId(null)
      return
    }

    // Poi assegna la Hero all'elemento scelto.
    const { error: heroError } = await supabase
      .from('project_media')
      .update({ is_cover: true })
      .eq('id', item.id)

    if (heroError) {
      setError(heroError.message)
    } else {
      setMessage('Immagine Hero aggiornata.')
      await loadMedia()
    }

    setHeroSavingId(null)
  }

  // Modifica temporaneamente le impostazioni del ritaglio.
  const updateCropDraft = (item, field, value) => {
    const current = cropDrafts[item.id] || {
      crop_x: item.crop_x ?? 50,
      crop_y: item.crop_y ?? 50,
      crop_zoom: item.crop_zoom ?? 1,
      crop_aspect_ratio: item.crop_aspect_ratio || '16:9'
    }

    setCropDrafts((previous) => ({
      ...previous,
      [item.id]: {
        ...current,
        [field]: value
      }
    }))
  }

  // Salva il ritaglio individuale nel database.
  const handleSaveCrop = async (item) => {
    const crop = cropDrafts[item.id]

    if (!crop) return

    setCropSavingId(item.id)
    setError('')
    setMessage('')

    const { error: cropError } = await supabase
      .from('project_media')
      .update({
        crop_x: crop.crop_x,
        crop_y: crop.crop_y,
        crop_zoom: crop.crop_zoom,
        crop_aspect_ratio: crop.crop_aspect_ratio
      })
      .eq('id', item.id)

    if (cropError) {
      setError(cropError.message)
    } else {
      setMessage('Ritaglio salvato correttamente.')
      setCropDrafts((previous) => {
        const updated = { ...previous }
        delete updated[item.id]
        return updated
      })
      await loadMedia()
    }

    setCropSavingId(null)
  }

  // Anteprima con formato e ritaglio selezionati.
   // Anteprima con formato e ritaglio selezionati.
  const renderPreview = (asset, url, crop = DEFAULT_CROP) => {
    const ratio = crop.crop_aspect_ratio || '16:9'
    const x = crop.crop_x ?? 50
    const y = crop.crop_y ?? 50
    const zoom = crop.crop_zoom ?? 1

    const frameStyle = {
      width: '100%',
      aspectRatio: ratio.replace(':', ' / '),
      overflow: 'hidden',
      background: '#111',
      position: 'relative'
    }

    const mediaStyle = {
      width: '100%',
      height: '100%',
      objectFit: 'cover',
      objectPosition: `${x}% ${y}%`,
      transform: `scale(${zoom})`,
      transformOrigin: `${x}% ${y}%`,
      display: 'block'
    }

    if (!url) {
      return (
        <div style={{
          ...frameStyle,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#aaa',
          fontSize: '12px'
        }}>
          ANTEPRIMA NON DISPONIBILE
        </div>
      )
    }

    return (
      <div style={frameStyle}>
        {asset.media_type === 'video' ? (
          <video
            src={url}
            controls
            playsInline
            preload="metadata"
            style={mediaStyle}
          />
        ) : (
          <img
            src={url}
            alt={asset.original_filename}
            loading="lazy"
            style={mediaStyle}
          />
        )}
      </div>
    )
  }

  return (
    <div style={{ marginTop: '20px' }}>

      <section>
        <h3>CARICA NUOVO MEDIA</h3>

        <label htmlFor="media-upload-input">
          Seleziona fotografie o video
        </label>

        <input
          id="media-upload-input"
          type="file"
          accept="image/*,video/*"
          onChange={(event) => {
            setFile(event.target.files?.[0] || null)
            setError('')
            setMessage('')
          }}
          style={{
            display: 'block',
            marginTop: '12px',
            marginBottom: '18px'
          }}
        />

        {file && (
          <p>
            File selezionato: <strong>{file.name}</strong>
          </p>
        )}

        <button
          type="button"
          onClick={handleUpload}
          disabled={!file || uploading}
        >
          {uploading
            ? 'CARICAMENTO...'
            : 'CARICA E AGGIUNGI AL PROGETTO'}
        </button>
      </section>

      {message && (
        <p style={{ color: '#8ed6a0' }}>{message}</p>
      )}

      {error && (
        <p style={{ color: '#ff7777' }}>Errore: {error}</p>
      )}

      {projectId && (
        <>
          <section style={{ marginTop: '40px' }}>
            <p className="dashboard-label">MEDIA COLLEGATI</p>
            <h3>Contenuti del progetto</h3>

            <p style={{
              fontSize: '13px',
              color: '#aaa',
              lineHeight: 1.6
            }}>
              Ogni elemento può avere un ritaglio indipendente.
              Puoi anche inserire più volte la stessa fotografia.
            </p>

            {loadingMedia && <p>Caricamento contenuti...</p>}

            {!loadingMedia && mediaItems.length === 0 && (
              <p>Nessun contenuto presente in questo progetto.</p>
            )}

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
              gap: '22px',
              marginTop: '20px'
            }}>
              {mediaItems.map((item) => {
                const asset = item.media_assets

                if (!asset) return null

                const crop = cropDrafts[item.id] || {
                  crop_x: item.crop_x ?? 50,
                  crop_y: item.crop_y ?? 50,
                  crop_zoom: item.crop_zoom ?? 1,
                  crop_aspect_ratio: item.crop_aspect_ratio || '16:9'
                }

                return (
                  <div
                    key={item.id}
                    style={{
                      minWidth: 0,
                      padding: '12px',
                      background: '#171717',
                      border: item.is_cover
                        ? '1px solid #B69A65'
                        : '1px solid #333'
                    }}
                  >
                    {renderPreview(asset, previewUrls[asset.id], crop)}

                    {item.is_cover && (
                      <p style={{
                        color: '#B69A65',
                        fontSize: '11px',
                        fontWeight: 'bold',
                        letterSpacing: '1px'
                      }}>
                        ★ MEDIA HERO
                      </p>
                    )}

                    <p style={{
                      fontSize: '13px',
                      overflowWrap: 'anywhere'
                    }}>
                      {asset.original_filename}
                    </p>

                    <p style={{
                      fontSize: '11px',
                      color: '#aaa'
                    }}>
                      {(asset.status || 'draft').toUpperCase()}
                      {' · '}
                      {asset.media_type === 'video' ? 'VIDEO' : 'FOTO'}
                    </p>

                    {['photo', 'video'].includes(asset.media_type) && (
                      <div style={{
                        marginTop: '16px',
                        paddingTop: '12px',
                        borderTop: '1px solid #333'
                      }}>
                        <p style={{
                          fontSize: '11px',
                          fontWeight: 'bold',
                          letterSpacing: '1px'
                        }}>
                          IMPOSTAZIONI RITAGLIO
                        </p>

                        <label style={{ fontSize: '12px' }}>
                          Formato
                        </label>

                        <select
                          value={crop.crop_aspect_ratio}
                          onChange={(event) =>
                            updateCropDraft(
                              item,
                              'crop_aspect_ratio',
                              event.target.value
                            )
                          }
                          style={{
                            width: '100%',
                            marginTop: '5px',
                            marginBottom: '12px',
                            padding: '8px',
                            background: '#252525',
                            color: '#fff',
                            border: '1px solid #444'
                          }}
                        >
                          <option value="16:9">Orizzontale 16:9</option>
                          <option value="3:2">Fotografia 3:2</option>
                          <option value="1:1">Quadrato 1:1</option>
                          <option value="4:5">Verticale 4:5</option>
                          <option value="9:16">Verticale 9:16</option>
                        </select>

                        <label style={{ fontSize: '12px' }}>
                          Posizione orizzontale: {crop.crop_x}%
                        </label>

                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={crop.crop_x}
                          onChange={(event) =>
                            updateCropDraft(
                              item,
                              'crop_x',
                              Number(event.target.value)
                            )
                          }
                          style={{ width: '100%' }}
                        />

                        <label style={{ fontSize: '12px' }}>
                          Posizione verticale: {crop.crop_y}%
                        </label>

                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={crop.crop_y}
                          onChange={(event) =>
                            updateCropDraft(
                              item,
                              'crop_y',
                              Number(event.target.value)
                            )
                          }
                          style={{ width: '100%' }}
                        />

                        <label style={{ fontSize: '12px' }}>
                          Zoom: {Number(crop.crop_zoom).toFixed(1)}x
                        </label>

                        <input
                          type="range"
                          min="1"
                          max="3"
                          step="0.1"
                          value={crop.crop_zoom}
                          onChange={(event) =>
                            updateCropDraft(
                              item,
                              'crop_zoom',
                              Number(event.target.value)
                            )
                          }
                          style={{ width: '100%' }}
                        />

                        <button
                          type="button"
                          onClick={() => handleSaveCrop(item)}
                          disabled={
                            cropSavingId === item.id ||
                            !cropDrafts[item.id]
                          }
                          style={{ marginTop: '10px', width: '100%' }}
                        >
                          {cropSavingId === item.id
                            ? 'SALVATAGGIO...'
                            : 'SALVA RITAGLIO'}
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => handleSetHero(item)}
                      disabled={
  item.is_cover ||
  heroSavingId === item.id
}
                      style={{
                        marginTop: '12px',
                        width: '100%'
                      }}
                    >
                      {item.is_cover
                        ? 'HERO SELEZIONATA'
                        : heroSavingId === item.id
                          ? 'AGGIORNAMENTO...'
                          : 'IMPOSTA COME HERO'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRemoveFromProject(item)}
                      disabled={removingId === item.id}
                      style={{
                        marginTop: '8px',
                        width: '100%'
                      }}
                    >
                      {removingId === item.id
                        ? 'RIMOZIONE...'
                        : 'RIMUOVI DAL PROGETTO'}
                    </button>
                  </div>
                )
              })}
            </div>
          </section>

          <section style={{ marginTop: '45px' }}>
            <p className="dashboard-label">MEDIA LIBRARY</p>
            <h3>Seleziona dall'archivio</h3>

            <p style={{
              fontSize: '13px',
              color: '#aaa',
              lineHeight: 1.6
            }}>
              Puoi aggiungere lo stesso file più volte.
              Ogni aggiunta sarà un elemento indipendente e potrà
              avere un ritaglio differente.
            </p>

            {loadingArchive && <p>Caricamento archivio...</p>}

            {!loadingArchive && archiveItems.length === 0 && (
              <p>L'archivio non contiene ancora fotografie o video.</p>
            )}

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
              gap: '18px',
              marginTop: '20px'
            }}>
              {archiveItems.map((asset) => (
                <div key={asset.id} style={{ minWidth: 0 }}>
                  {renderPreview(
                    asset,
                    archivePreviewUrls[asset.id]
                  )}

                  <p style={{
                    fontSize: '13px',
                    overflowWrap: 'anywhere'
                  }}>
                    {asset.original_filename}
                  </p>

                  <p style={{
                    fontSize: '11px',
                    color: '#aaa'
                  }}>
                    {(asset.status || 'draft').toUpperCase()}
                    {' · '}
                    {asset.media_type === 'video' ? 'VIDEO' : 'FOTO'}
                  </p>

                  <button
                    type="button"
                    onClick={() => handleAddExisting(asset)}
                    disabled={linkingId === asset.id}
                    style={{ marginTop: '5px' }}
                  >
                    {linkingId === asset.id
                      ? 'AGGIUNTA...'
                      : 'AGGIUNGI AL PROGETTO'}
                  </button>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  )
}
