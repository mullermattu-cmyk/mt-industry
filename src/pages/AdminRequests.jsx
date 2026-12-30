
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'

const folders = [
  { id: 'Richiesta in sospeso', title: 'In sospeso', number: '01', color: 'red' },
  { id: 'Confermata', title: 'Confermate', number: '02', color: 'gold' },
  { id: 'Shooting', title: 'Shooting', number: '03', color: 'gold' },
  { id: 'Editing', title: 'Editing', number: '04', color: 'gold' },
  { id: 'Archiviata', title: 'Archiviate', number: '05', color: 'green' },
  { id: 'Non acquisita', title: 'Non acquisite', number: '06', color: 'grey' }
]

export default function AdminRequests() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedFolder, setSelectedFolder] = useState(null)
  const [expandedRequestId, setExpandedRequestId] = useState(null)
  const [pendingChange, setPendingChange] = useState(null)
const [saving, setSaving] = useState(false)
const [saveError, setSaveError] = useState('')

// MODIFICA PROGETTO
const [editingRequest, setEditingRequest] = useState(null)
const [editForm, setEditForm] = useState({})
const [editSaving, setEditSaving] = useState(false)
const [editError, setEditError] = useState('')

  useEffect(() => {
    let active = true

    const loadRequests = async () => {
      setLoading(true)
      setError('')

      const { data, error } = await supabase
        .from('project_requests')
        .select('*')
        .order('created_at', { ascending: false })

      if (!active) return

      if (error) {
        setError('Impossibile caricare le richieste.')
        setLoading(false)
        return
      }

      setRequests(data || [])
      setLoading(false)
    }

    loadRequests()

    return () => {
      active = false
    }
  }, [])

  const formatDate = (date) => {
    if (!date) return 'Non indicata'

    return new Date(date).toLocaleString('it-CH', {
      dateStyle: 'medium',
      timeStyle: 'short'
    })
  }

  const getStatus = (request) => {
    if (
      !request.status ||
      request.status === 'Nuova richiesta'
    ) {
      return 'Richiesta in sospeso'
    }

    return request.status
  }

  const openFolder = (index) => {
    setExpandedRequestId(null)
    setSelectedFolder(index)
  }

  const changeFolder = (direction) => {
    setExpandedRequestId(null)

    setSelectedFolder((current) => {
      const next = current + direction

      if (next < 0) return folders.length - 1
      if (next >= folders.length) return 0

      return next
    })
  }

  const askStatusChange = (request, newStatus) => {
    const oldStatus = getStatus(request)

    if (oldStatus === newStatus) return

    setSaveError('')

    setPendingChange({
      request,
      oldStatus,
      newStatus,
      projectName: request.project_name || ''
    })
  }

  const cancelStatusChange = () => {
    if (saving) return

    setPendingChange(null)
    setSaveError('')
  }

  const confirmStatusChange = async () => {
    if (!pendingChange || saving) return

    setSaving(true)
    setSaveError('')

    const { request, newStatus, projectName } = pendingChange

    const { error } = await supabase
      .from('project_requests')
      .update({
        status: newStatus,
        project_name: projectName.trim()
      })
      .eq('id', request.id)

    if (error) {
      setSaveError(
        'Non è stato possibile salvare la modifica. Riprova.'
      )
      setSaving(false)
      return
    }

    setRequests((current) =>
      current.map((item) =>
        item.id === request.id
          ? {
              ...item,
              status: newStatus,
              project_name: projectName.trim()
            }
          : item
      )
    )

    setPendingChange(null)
    setSaving(false)
  }

    // APERTURA MODIFICA PROGETTO
  const openEditProject = (request) => {
    setEditError('')

    setEditForm({
      first_name: request.first_name || '',
      last_name: request.last_name || '',
      email: request.email || '',
      service: request.service || '',
      project_date: request.project_date || '',
      description: request.description || '',
      project_name: request.project_name || ''
    })

    setEditingRequest(request)
  }

  // CHIUSURA MODIFICA PROGETTO
  const closeEditProject = () => {
    if (editSaving) return

    setEditingRequest(null)
    setEditForm({})
    setEditError('')
  }

  // SALVATAGGIO MODIFICA PROGETTO
  const saveEditProject = async () => {
    if (!editingRequest || editSaving) return

    setEditSaving(true)
    setEditError('')

    const updatedData = {
      first_name: editForm.first_name.trim(),
      last_name: editForm.last_name.trim(),
      email: editForm.email.trim(),
      service: editForm.service.trim(),
      project_date: editForm.project_date || null,
      description: editForm.description.trim(),
      project_name: editForm.project_name.trim()
    }

    if (
      !updatedData.first_name ||
      !updatedData.last_name ||
      !updatedData.email ||
      !updatedData.service ||
      !updatedData.project_name
    ) {
      setEditError('Compila tutti i campi obbligatori.')
      setEditSaving(false)
      return
    }

    const { error } = await supabase
      .from('project_requests')
      .update(updatedData)
      .eq('id', editingRequest.id)

    if (error) {
      setEditError('Impossibile salvare le modifiche. Riprova.')
      setEditSaving(false)
      return
    }

    setRequests((current) =>
      current.map((item) =>
        item.id === editingRequest.id
          ? { ...item, ...updatedData }
          : item
      )
    )

    setEditingRequest(null)
    setEditForm({})
    setEditSaving(false)
  }
  const currentFolder =
    selectedFolder === null ? null : folders[selectedFolder]

  const folderRequests = selectedFolder === null
  ? []
  : requests
      .filter(
        (request) =>
          getStatus(request) === currentFolder.id
      )
      .sort((a, b) => {
        if (
          currentFolder.id === 'Confermata' ||
          currentFolder.id === 'Shooting' ||
          currentFolder.id === 'Editing'
        ) {
          const dateA = a.project_date
            ? new Date(a.project_date).getTime()
            : Infinity

          const dateB = b.project_date
            ? new Date(b.project_date).getTime()
            : Infinity

          return dateA - dateB
        }

        return new Date(b.created_at) - new Date(a.created_at)
      })

  return (
    <main className="admin-dashboard">

      <header className="dashboard-header">
        <div>
          <p className="admin-eyebrow">MT INDUSTRY</p>
          <span className="dashboard-private">
            PRIVATE ADMINISTRATION
          </span>
        </div>

        <div className="dashboard-header-links">
  <Link
    to="/mt-punk/dashboard"
    className="dashboard-logout"
  >
    ← DASHBOARD
  </Link>

  {selectedFolder !== null && (
    <button
      type="button"
      className="dashboard-logout"
      onClick={() => {
        setSelectedFolder(null)
        setExpandedRequestId(null)
      }}
    >
      ← RICHIESTE
    </button>
  )}
</div>
      </header>

      <section className="dashboard-welcome">
        <p className="dashboard-label">CLIENT MANAGEMENT</p>
        <h1>Richieste<span>.</span></h1>
        <p>Gestisci e organizza i progetti dei tuoi clienti.</p>
      </section>

      {loading && <p>Caricamento delle richieste...</p>}

      {error && <p role="alert">{error}</p>}

      {!loading && !error && (
        <>
          {selectedFolder === null ? (
            <section className="request-folders">

              <div className="requests-heading">
                <h2>Cartelle di lavoro</h2>
                <span>{requests.length} richieste totali</span>
              </div>

              <div className="request-folders-grid">
                {folders.map((folder, index) => {
                  const count = requests.filter(
                    (request) =>
                      getStatus(request) === folder.id
                  ).length

                  return (
                    <button
                      key={folder.id}
                      className={`request-folder folder-${folder.color}`}
                      onClick={() => openFolder(index)}
                    >
                      <span className="folder-number">
                        {folder.number}
                      </span>

                      <span className="folder-title">
                        {folder.title}
                      </span>

                      <span className="folder-count">
                        {count} richieste
                      </span>

                      <span className="folder-open">
                        APRI CARTELLA ↗
                      </span>
                    </button>
                  )
                })}
              </div>

            </section>
          ) : (
            <section className="requests-content">

              <nav className="folder-navigation">
                <button
                  className="folder-arrow"
                  onClick={() => changeFolder(-1)}
                  aria-label="Cartella precedente"
                >
                  ←
                </button>

                <button
                  className="folder-current"
                  onClick={() => {
                    setSelectedFolder(null)
                    setExpandedRequestId(null)
                  }}
                >
                  <span>
                    CARTELLA {currentFolder.number} DI 06
                  </span>

                  <strong>{currentFolder.title}</strong>

                  <span>TORNA ALLE CARTELLE</span>
                </button>

                <button
                  className="folder-arrow"
                  onClick={() => changeFolder(1)}
                  aria-label="Cartella successiva"
                >
                  →
                </button>
              </nav>

              <div className="requests-heading">
                <h2>{currentFolder.title}</h2>
                <span>{folderRequests.length} richieste</span>
              </div>

              {folderRequests.length === 0 && (
                <p className="requests-empty">
                  Questa cartella è vuota.
                </p>
              )}

              {folderRequests.map((request) => {
                const isExpanded = expandedRequestId === request.id

                return (
                  <article
  className={`request-card ${
    getStatus(request) === 'Richiesta in sospeso'
      ? 'request-card-pending'
      : ''
  }`}
  key={request.id}
>
                    <button
                      type="button"
                      className="project-card-title"
                      onClick={() =>
                        setExpandedRequestId(
                          isExpanded ? null : request.id
                        )
                      }
                    >
                      <span>
  {request.project_name || 'Progetto senza titolo'}

  {getStatus(request) === 'Richiesta in sospeso' && (
    <small className="pending-indicator">
      NUOVA RICHIESTA
    </small>
  )}
</span>

                      <span>
                        {isExpanded ? '−' : '+'}
                      </span>
                    </button>

                    {isExpanded && (
                      <div className="project-card-details">

                        <div className="request-card-header">
                          <h3>
                            {request.first_name} {request.last_name}
                          </h3>

                          <span className="request-status">
                            {getStatus(request)}
                          </span>
                        </div>

                        <p>
                          <strong>Email:</strong> {request.email}
                        </p>

                        <p>
                          <strong>Servizio:</strong> {request.service}
                        </p>

                        <p>
                          <strong>Data progetto:</strong>{' '}
                          {request.project_date || 'Non indicata'}
                        </p>

                        <p>
                          <strong>Ricevuta il:</strong>{' '}
                          {formatDate(request.created_at)}
                        </p>

                        <div className="request-description">
                          <strong>Descrizione:</strong>
                          <p>{request.description}</p>
                        </div>

                        <div className="request-status-control">
                          <label htmlFor={`status-${request.id}`}>
                            CAMBIA STATO
                          </label>

                          <select
                            id={`status-${request.id}`}
                            value={getStatus(request)}
                            onChange={(event) =>
                              askStatusChange(request, event.target.value)
                            }
                          >
                            {folders.map((folder) => (
                              <option key={folder.id} value={folder.id}>
                                {folder.title}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="edit-project-action">
  <button
    type="button"
    onClick={() => openEditProject(request)}
  >
    MODIFICA PROGETTO ↗
  </button>
</div>
                      </div>
                    )}
                  </article>
                )
              })}

            </section>
          )}
        </>
      )}

      {pendingChange && (
        <div className="status-modal-backdrop">
          <div
            className="status-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="status-modal-title"
          >
            <p className="status-modal-label">
              CONFERMA OPERAZIONE
            </p>

            <h2 id="status-modal-title">
              Modificare lo stato?
            </h2>

            <p className="status-modal-description">
              Stai per spostare questa richiesta in una nuova cartella.
            </p>

            <div className="project-name-field">
              <label htmlFor="project-name">
                NOME DEL PROGETTO
              </label>

              <input
                id="project-name"
                type="text"
                value={pendingChange.projectName}
                onChange={(event) =>
                  setPendingChange((current) => ({
                    ...current,
                    projectName: event.target.value
                  }))
                }
                placeholder="Es. Müller 01"
              />
            </div>

            <div className="status-modal-change">
              <span>STATO ATTUALE</span>
              <strong>{pendingChange.oldStatus}</strong>

              <span className="status-modal-arrow">↓</span>

              <span>NUOVO STATO</span>
              <strong>{pendingChange.newStatus}</strong>
            </div>

            <p className="status-modal-note">
              Confermando, la modifica verrà salvata e la richiesta
              sarà spostata automaticamente nella nuova cartella.
            </p>

            {saveError && (
              <p className="status-modal-error" role="alert">
                {saveError}
              </p>
            )}

            <div className="status-modal-actions">
              <button
                type="button"
                onClick={cancelStatusChange}
                disabled={saving}
              >
                Annulla
              </button>

              <button
                type="button"
                onClick={confirmStatusChange}
                disabled={saving}
              >
                {saving ? 'SALVATAGGIO...' : 'CONFERMA SCELTA'}
              </button>
            </div>
          </div>
        </div>
      )}

      {editingRequest && (
        <div className="status-modal-backdrop">
          <div
            className="status-modal edit-project-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-project-title"
          >
            <p className="status-modal-label">
              PROJECT MANAGEMENT
            </p>

            <h2 id="edit-project-title">
              Modifica progetto.
            </h2>

            <p className="status-modal-description">
              Modifica i dati della richiesta selezionata.
            </p>

            <div className="edit-project-form">

              <div className="project-name-field">
                <label htmlFor="edit-project-name">
                  NOME DEL PROGETTO *
                </label>
                <input
                  id="edit-project-name"
                  type="text"
                  value={editForm.project_name || ''}
                  onChange={(event) =>
                    setEditForm((current) => ({
                      ...current,
                      project_name: event.target.value
                    }))
                  }
                />
              </div>

              <div className="edit-project-row">
                <div className="project-name-field">
                  <label htmlFor="edit-first-name">
                    NOME *
                  </label>
                  <input
                    id="edit-first-name"
                    type="text"
                    value={editForm.first_name || ''}
                    onChange={(event) =>
                      setEditForm((current) => ({
                        ...current,
                        first_name: event.target.value
                      }))
                    }
                  />
                </div>

                <div className="project-name-field">
                  <label htmlFor="edit-last-name">
                    COGNOME *
                  </label>
                  <input
                    id="edit-last-name"
                    type="text"
                    value={editForm.last_name || ''}
                    onChange={(event) =>
                      setEditForm((current) => ({
                        ...current,
                        last_name: event.target.value
                      }))
                    }
                  />
                </div>
              </div>

              <div className="project-name-field">
                <label htmlFor="edit-email">
                  EMAIL *
                </label>
                <input
                  id="edit-email"
                  type="email"
                  value={editForm.email || ''}
                  onChange={(event) =>
                    setEditForm((current) => ({
                      ...current,
                      email: event.target.value
                    }))
                  }
                />
              </div>

              <div className="edit-project-row">
                <div className="project-name-field">
                  <label htmlFor="edit-service">
                    SERVIZIO *
                  </label>
                  <input
                    id="edit-service"
                    type="text"
                    value={editForm.service || ''}
                    onChange={(event) =>
                      setEditForm((current) => ({
                        ...current,
                        service: event.target.value
                      }))
                    }
                  />
                </div>

                <div className="project-name-field">
                  <label htmlFor="edit-date">
                    DATA PROGETTO
                  </label>
                  <input
                    id="edit-date"
                    type="date"
                    value={editForm.project_date || ''}
                    onChange={(event) =>
                      setEditForm((current) => ({
                        ...current,
                        project_date: event.target.value
                      }))
                    }
                  />
                </div>
              </div>

              <div className="project-name-field">
                <label htmlFor="edit-description">
                  DESCRIZIONE
                </label>
                <textarea
                  id="edit-description"
                  rows="5"
                  value={editForm.description || ''}
                  onChange={(event) =>
                    setEditForm((current) => ({
                      ...current,
                      description: event.target.value
                    }))
                  }
                />
              </div>

            </div>

            {editError && (
              <p className="status-modal-error" role="alert">
                {editError}
              </p>
            )}

            <div className="status-modal-actions">
              <button
                type="button"
                onClick={closeEditProject}
                disabled={editSaving}
              >
                ANNULLA
              </button>

              <button
                type="button"
                onClick={saveEditProject}
                disabled={editSaving}
              >
                {editSaving ? 'SALVATAGGIO...' : 'SALVA MODIFICHE'}
              </button>
            </div>

          </div>
        </div>
      )}

      <footer className="dashboard-footer">
        MT INDUSTRY · PRIVATE AREA
      </footer>

    </main>
  )
}
