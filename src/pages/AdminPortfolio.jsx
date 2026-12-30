
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import MediaUploader from '../components/media/MediaUploader'

function createSlug(value) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function statusLabel(status) {
  if (status === 'published') return 'PUBBLICATO'
  if (status === 'archived') return 'ARCHIVIATO'
  return 'BOZZA'
}

const emptyForm = {
  title: '',
  albumId: '',
  description: '',
  status: 'draft'
}

export default function AdminPortfolio() {
  const [projects, setProjects] = useState([])
  const [albums, setAlbums] = useState([])
  const [projectAlbums, setProjectAlbums] = useState({})

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)

  const [expandedProjectId, setExpandedProjectId] = useState(null)
  const [editingProjectId, setEditingProjectId] = useState(null)

  const [form, setForm] = useState(emptyForm)
  const [editForm, setEditForm] = useState(emptyForm)

  const loadProjects = async () => {
    setLoading(true)
    setError('')

    const { data: projectsData, error: projectsError } = await supabase
      .from('projects')
      .select('id, title, slug, category, description, status, created_at')
      .order('sort_order', { ascending: true })

    const { data: albumsData, error: albumsError } = await supabase
      .from('albums')
      .select('id, name, slug, category, status')
      .order('sort_order', { ascending: true })

    const { data: linksData, error: linksError } = await supabase
      .from('album_projects')
      .select('id, album_id, project_id, sort_order')

    if (projectsError) {
      setError(projectsError.message)
    } else if (albumsError) {
      setError('Errore nel caricamento degli album: ' + albumsError.message)
    } else if (linksError) {
      setError('Errore nel caricamento dei collegamenti: ' + linksError.message)
    } else {
      const albumMap = {}

      ;(linksData || []).forEach((link) => {
        albumMap[link.project_id] = link.album_id
      })

      setProjects(projectsData || [])
      setAlbums(albumsData || [])
      setProjectAlbums(albumMap)
    }

    setLoading(false)
  }

  useEffect(() => {
    loadProjects()
  }, [])

  // Recupera l'album del progetto.
  // Se il collegamento non esiste ancora, usa la vecchia categoria
  // per individuare l'album corrispondente.
  const getProjectAlbumId = (project) => {
    const linkedAlbumId = projectAlbums[project.id]

    if (linkedAlbumId) {
      return linkedAlbumId
    }

    const oldCategory = (project.category || '').toLowerCase()

    const matchingAlbum = albums.find((album) => {
      return (
        (album.name || '').toLowerCase() === oldCategory ||
        (album.slug || '').toLowerCase() === oldCategory ||
        (album.category || '').toLowerCase() === oldCategory
      )
    })

    return matchingAlbum?.id || ''
  }

  const handleChange = (event) => {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value
    }))

    setError('')
    setSuccess('')
  }

  const handleEditChange = (event) => {
    const { name, value } = event.target

    setEditForm((previous) => ({
      ...previous,
      [name]: value
    }))

    setError('')
    setSuccess('')
  }

  // Crea un progetto e lo collega all'album selezionato.
  const handleCreateProject = async (event) => {
    event.preventDefault()

    if (!form.title.trim()) {
      setError('Inserisci il titolo del progetto.')
      return
    }

    const selectedAlbum = albums.find(
      (album) => album.id === form.albumId
    )

    if (!selectedAlbum) {
      setError('Seleziona un album.')
      return
    }

    setSaving(true)
    setError('')
    setSuccess('')

    const { data: newProject, error: projectError } = await supabase
      .from('projects')
      .insert({
        title: form.title.trim(),
        slug: createSlug(form.title),
        category: selectedAlbum.name,
        description: form.description.trim(),
        status: form.status,
        sort_order: projects.length
      })
      .select('id')
      .single()

    if (projectError) {
      setError(projectError.message)
      setSaving(false)
      return
    }

    const { error: albumError } = await supabase
      .from('album_projects')
      .insert({
        album_id: selectedAlbum.id,
        project_id: newProject.id,
        sort_order: 0
      })

    if (albumError) {
      setError(
        'Progetto creato, ma collegamento album non riuscito: ' +
        albumError.message
      )
      setSaving(false)
      await loadProjects()
      return
    }

    setForm(emptyForm)
    setShowForm(false)
    setSaving(false)

    setSuccess(
      `Progetto creato e collegato all'album ${selectedAlbum.name}.`
    )

    await loadProjects()
  }

  const toggleProject = (project) => {
    if (expandedProjectId === project.id) {
      setExpandedProjectId(null)
      setEditingProjectId(null)
      return
    }

    setExpandedProjectId(project.id)
    setEditingProjectId(null)

    setEditForm({
      title: project.title || '',
      albumId: getProjectAlbumId(project),
      description: project.description || '',
      status: project.status || 'draft'
    })

    setError('')
    setSuccess('')
  }

  // Aggiorna il progetto e il suo collegamento album.
  const handleEditProject = async (event, project) => {
    event.preventDefault()

    if (!editForm.title.trim()) {
      setError('Inserisci il titolo del progetto.')
      return
    }

    const selectedAlbum = albums.find(
      (album) => album.id === editForm.albumId
    )

    if (!selectedAlbum) {
      setError('Seleziona un album.')
      return
    }

    setSaving(true)
    setError('')
    setSuccess('')

    const { error: projectError } = await supabase
      .from('projects')
      .update({
        title: editForm.title.trim(),
        slug: createSlug(editForm.title),
        category: selectedAlbum.name,
        description: editForm.description.trim(),
        status: editForm.status
      })
      .eq('id', project.id)

    if (projectError) {
      setError(projectError.message)
      setSaving(false)
      return
    }

    const { data: existingLinks, error: linksError } = await supabase
      .from('album_projects')
      .select('id')
      .eq('project_id', project.id)

    if (linksError) {
      setError(
        'Progetto aggiornato, ma verifica del collegamento non riuscita: ' +
        linksError.message
      )
      setSaving(false)
      await loadProjects()
      return
    }

    if (existingLinks && existingLinks.length > 0) {
      const firstLink = existingLinks[0]

      const { error: updateLinkError } = await supabase
        .from('album_projects')
        .update({
          album_id: selectedAlbum.id
        })
        .eq('id', firstLink.id)

      if (updateLinkError) {
        setError(
          'Progetto aggiornato, ma collegamento album non riuscito: ' +
          updateLinkError.message
        )
        setSaving(false)
        await loadProjects()
        return
      }

      const duplicateIds = existingLinks
        .slice(1)
        .map((link) => link.id)

      if (duplicateIds.length > 0) {
        const { error: duplicateError } = await supabase
          .from('album_projects')
          .delete()
          .in('id', duplicateIds)

        if (duplicateError) {
          setError(
            'Progetto aggiornato, ma pulizia dei collegamenti duplicati non riuscita: ' +
            duplicateError.message
          )
          setSaving(false)
          await loadProjects()
          return
        }
      }
    } else {
      const { error: insertLinkError } = await supabase
        .from('album_projects')
        .insert({
          album_id: selectedAlbum.id,
          project_id: project.id,
          sort_order: 0
        })

      if (insertLinkError) {
        setError(
          'Progetto aggiornato, ma collegamento album non riuscito: ' +
          insertLinkError.message
        )
        setSaving(false)
        await loadProjects()
        return
      }
    }

    setEditingProjectId(null)
    setSaving(false)

    setSuccess(
      `Progetto aggiornato e collegato all'album ${selectedAlbum.name}.`
    )

    await loadProjects()
  }

  const newFormAlbum = albums.find(
    (album) => album.id === form.albumId
  )

  const editFormAlbum = albums.find(
    (album) => album.id === editForm.albumId
  )

  return (
    <main className="admin-dashboard">

      <header className="dashboard-header">
        <div>
          <p className="admin-eyebrow">MT INDUSTRY</p>
          <span className="dashboard-private">
            PRIVATE ADMINISTRATION
          </span>
        </div>
      </header>

      <section className="dashboard-welcome">
        <p className="dashboard-label">CONTENT MANAGEMENT</p>
        <h1>Portfolio<span>.</span></h1>
        <p>Gestisci i tuoi progetti fotografici e audiovisivi.</p>
      </section>

      <section className="dashboard-sections">
        <article className="dashboard-card">
          <span className="dashboard-card-number">01</span>
          <h2>Progetti</h2>
          <p>Progetti presenti nel database.</p>
          <span className="dashboard-card-status">
            {projects.length} PROGETTI
          </span>
        </article>
      </section>

      <section className="dashboard-sections">
        <article className="dashboard-card">

          <h2>Archivio progetti</h2>

          <button
            type="button"
            onClick={() => {
              setShowForm(!showForm)
              setError('')
              setSuccess('')
            }}
          >
            {showForm ? 'CHIUDI' : '+ NUOVO PROGETTO'}
          </button>

          {showForm && (
            <form onSubmit={handleCreateProject}>

              <label>Titolo progetto</label>
              <input
                type="text"
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="Es. BMW M3 Competition"
                required
              />

              <label>Album</label>
              <select
                name="albumId"
                value={form.albumId}
                onChange={handleChange}
                required
              >
                <option value="">Seleziona un album</option>

                {albums.map((album) => (
                  <option key={album.id} value={album.id}>
                    {album.name}
                  </option>
                ))}
              </select>

              {newFormAlbum && (
                <p style={{ fontSize: '12px', opacity: 0.7 }}>
                  Il progetto verrà inserito nell'album: {newFormAlbum.name}
                </p>
              )}

              <label>Descrizione</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Descrivi il progetto..."
                rows="5"
              />

              <label>Stato</label>
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
              >
                <option value="draft">Bozza</option>
                <option value="published">Pubblicato</option>
                <option value="archived">Archiviato</option>
              </select>

              <button
                type="submit"
                disabled={saving || !form.albumId}
              >
                {saving ? 'SALVATAGGIO...' : 'SALVA PROGETTO'}
              </button>

            </form>
          )}

          {error && (
            <p style={{ color: '#ff7777' }}>
              Errore: {error}
            </p>
          )}

          {success && (
            <p style={{ color: '#9bd6a5' }}>
              {success}
            </p>
          )}

          {loading && <p>Caricamento...</p>}

          {!loading && !error && projects.length === 0 && (
            <p>Non ci sono ancora progetti nel database.</p>
          )}

          <div className="project-accordion">

            {projects.map((project) => {
              const isExpanded = expandedProjectId === project.id
              const isEditing = editingProjectId === project.id

              const albumId = getProjectAlbumId(project)

              const albumName = albums.find(
                (album) => album.id === albumId
              )?.name

              return (
                <div
                  className="project-accordion-item"
                  key={project.id}
                >

                  <button
                    type="button"
                    className="project-accordion-header"
                    onClick={() => toggleProject(project)}
                    aria-expanded={isExpanded}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '20px',
                      textAlign: 'left',
                      padding: '22px 0',
                      background: 'transparent',
                      border: 'none',
                      borderBottom: '1px solid rgba(255,255,255,0.15)',
                      color: 'inherit',
                      cursor: 'pointer'
                    }}
                  >

                    <span>
                      <strong>{project.title}</strong>

                      <span style={{
                        display: 'block',
                        marginTop: '6px',
                        fontSize: '11px',
                        opacity: 0.6,
                        letterSpacing: '1px'
                      }}>
                        {albumName || 'NESSUN ALBUM'}
                        {' · '}
                        {statusLabel(project.status)}
                      </span>
                    </span>

                    <span style={{ fontSize: '20px' }}>
                      {isExpanded ? '−' : '+'}
                    </span>

                  </button>

                  {isExpanded && (
                    <div
                      className="project-accordion-content"
                      style={{
                        padding: '25px 0 35px'
                      }}
                    >

                      <p className="dashboard-label">
                        DETTAGLI PROGETTO
                      </p>

                      {!isEditing ? (
                        <>
                          <h2>{project.title}</h2>

                          <p>
                            <strong>Album:</strong>{' '}
                            {albumName || 'Non assegnato'}
                          </p>

                          <p>
                            <strong>Stato:</strong>{' '}
                            {statusLabel(project.status)}
                          </p>

                          <p>
                            <strong>Indirizzo progetto:</strong>{' '}
                            {project.slug}
                          </p>

                          <div style={{ marginTop: '25px' }}>
                            <h3>Descrizione</h3>

                            <p>
                              {project.description ||
                                'Nessuna descrizione inserita.'}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setEditForm({
                                title: project.title || '',
                                albumId: getProjectAlbumId(project),
                                description: project.description || '',
                                status: project.status || 'draft'
                              })

                              setEditingProjectId(project.id)
                              setError('')
                              setSuccess('')
                            }}
                            style={{ marginTop: '20px' }}
                          >
                            MODIFICA PROGETTO
                          </button>
                        </>
                      ) : (
                        <form
                          onSubmit={(event) =>
                            handleEditProject(event, project)
                          }
                        >

                          <label>Titolo progetto</label>
                          <input
                            type="text"
                            name="title"
                            value={editForm.title}
                            onChange={handleEditChange}
                            required
                          />

                          <label>Album</label>
                          <select
                            name="albumId"
                            value={editForm.albumId}
                            onChange={handleEditChange}
                            required
                          >
                            <option value="">Seleziona un album</option>

                            {albums.map((album) => (
                              <option key={album.id} value={album.id}>
                                {album.name}
                              </option>
                            ))}
                          </select>

                          {editFormAlbum && (
                            <p style={{ fontSize: '12px', opacity: 0.7 }}>
                              Album selezionato: {editFormAlbum.name}
                            </p>
                          )}

                          <label>Descrizione</label>
                          <textarea
                            name="description"
                            value={editForm.description}
                            onChange={handleEditChange}
                            rows="5"
                          />

                          <label>Stato</label>
                          <select
                            name="status"
                            value={editForm.status}
                            onChange={handleEditChange}
                          >
                            <option value="draft">Bozza</option>
                            <option value="published">Pubblicato</option>
                            <option value="archived">Archiviato</option>
                          </select>

                          <button
                            type="submit"
                            disabled={saving || !editForm.albumId}
                          >
                            {saving ? 'SALVATAGGIO...' : 'SALVA MODIFICHE'}
                          </button>

                          <button
                            type="button"
                            onClick={() => setEditingProjectId(null)}
                            disabled={saving}
                          >
                            ANNULLA
                          </button>

                        </form>
                      )}

                      <div style={{ marginTop: '35px' }}>

                        <p className="dashboard-label">
                          CONTENUTI MULTIMEDIALI
                        </p>

                        <h3>Fotografie e video</h3>

                        <MediaUploader projectId={project.id} />

                      </div>

                    </div>
                  )}

                </div>
              )
            })}

          </div>

        </article>
      </section>

      <footer className="dashboard-footer">
        MT INDUSTRY · PORTFOLIO MANAGEMENT
      </footer>

    </main>
  )
}
