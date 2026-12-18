'use client'

import { useState, useEffect, use, useCallback } from "react"
import Link from "next/link"
import Footer from "../../../../components/Footer"
import Breadcrumb from "../../../../components/Breadcrumb"
import { candidateService } from "../../../../services/candidateService"
import { apiRequest } from "../../../../services/api"

/* ───────────── small UI helpers ───────────── */
const NAVY = '#122359'
const GOLD = '#ffa300'

const inputStyle = {
  width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1',
  borderRadius: '8px', fontSize: '14px', background: '#fff', color: '#1e293b',
}
const labelStyle = { fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '4px', display: 'block' }
const btn = (bg, color = '#fff', border = bg) => ({
  background: bg, color, border: `1px solid ${border}`, borderRadius: '8px',
  padding: '8px 18px', fontWeight: 700, fontSize: '13px', cursor: 'pointer',
})

function Field({ field, value, onChange }) {
  const { key, label, type = 'text', options, required, full, hint } = field
  const wrap = { gridColumn: full ? '1 / -1' : 'auto' }

  let input
  if (type === 'textarea') {
    input = <textarea rows={4} style={inputStyle} value={value ?? ''} onChange={(e) => onChange(key, e.target.value)} />
  } else if (type === 'select') {
    input = (
      <select style={inputStyle} value={value ?? ''} onChange={(e) => onChange(key, e.target.value)}>
        <option value="">— Select —</option>
        {options.map((o) => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
      </select>
    )
  } else if (type === 'checkbox') {
    return (
      <label style={{ ...wrap, display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', color: '#1e293b', paddingTop: '22px' }}>
        <input type="checkbox" checked={!!value} onChange={(e) => onChange(key, e.target.checked)} />
        {label}
      </label>
    )
  } else {
    input = <input type={type} style={inputStyle} value={value ?? ''} onChange={(e) => onChange(key, e.target.value)} />
  }

  return (
    <div style={wrap}>
      <label style={labelStyle}>{label}{required && <span style={{ color: '#c62828' }}> *</span>}</label>
      {input}
      {hint && <span style={{ fontSize: '11px', color: '#94a3b8' }}>{hint}</span>}
    </div>
  )
}

function FieldGrid({ fields, values, onChange }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
      {fields.map((f) => (
        <Field key={f.key} field={f} value={values[f.key]} onChange={onChange} />
      ))}
    </div>
  )
}

function Card({ title, children, action }) {
  return (
    <div className="panel-white mb-20" style={{ padding: '22px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h5 style={{ margin: 0, color: NAVY, fontWeight: 700 }}>{title}</h5>
        {action}
      </div>
      {children}
    </div>
  )
}

/* Turns "1995-05-12", "1995-05-12T00:00:00" or "12/05/1995" into "1995-05-12" for <input type="date"> */
const toDateInput = (v) => {
  if (!v) return ''
  const str = String(v).trim()
  const iso = str.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`
  const dmy = str.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/)
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`
  const d = new Date(str)
  return isNaN(d) ? '' : d.toISOString().slice(0, 10)
}

/* Views a stored document in-page. The file is fetched through the admin-protected
   API (Bearer token) and shown from an in-memory blob; no storage URL is exposed. */
function DocumentViewer({ doc, candidateName, onClose }) {
  const [blobUrl, setBlobUrl] = useState(null)
  const [isPdf, setIsPdf] = useState(false)
  const [isImage, setIsImage] = useState(true)
  const [state, setState] = useState('loading') // loading | ready | error

  useEffect(() => {
    if (!doc?.viewPath) { setState('error'); return }
    let cancelled = false
    let objectUrl = null
    setState('loading'); setBlobUrl(null)

    apiRequest(doc.viewPath, { method: 'GET', responseType: 'blob', quietStatuses: [404] })
      .then((blob) => {
        if (cancelled) return
        objectUrl = URL.createObjectURL(blob)
        setIsPdf(blob.type === 'application/pdf')
        setIsImage(String(blob.type).startsWith('image/'))
        setBlobUrl(objectUrl)
        setState('ready')
      })
      .catch(() => { if (!cancelled) setState('error') })

    return () => { cancelled = true; if (objectUrl) URL.revokeObjectURL(objectUrl) }
  }, [doc])

  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(10,20,50,0.72)',
      backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px',
    }}>
      <div onClick={(e) => e.stopPropagation()} style={{
        background: '#fff', borderRadius: '16px', maxWidth: '780px', width: '100%',
        overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,0.35)',
      }}>
        <div style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0' }}>
          <div>
            <h6 style={{ margin: 0, color: NAVY, fontWeight: 700 }}>{doc.title}</h6>
            <span style={{ fontSize: '12px', color: '#64748b' }}>Uploaded {doc.uploadedOn}</span>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button disabled={state !== 'ready'} onClick={() => downloadDocument(doc, candidateName).catch(() => setState('error'))}
              style={btn('#fff', '#1D4ED8', '#bfdbfe')}>Download</button>
            <button onClick={onClose} style={btn('#f1f5f9', '#475569', '#f1f5f9')}>Close</button>
          </div>
        </div>
        <div style={{ background: '#f8fafc', padding: '20px', maxHeight: '70vh', minHeight: '120px', overflow: 'auto', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          {state === 'loading' && <span style={{ fontSize: '13px', color: '#64748b' }}>Loading document…</span>}
          {state === 'error' && <span style={{ fontSize: '13px', color: '#c62828' }}>Unable to load this document. It may have been removed, or your session may have expired.</span>}
          {state === 'ready' && (isPdf
            ? <iframe src={blobUrl} title={doc.title} style={{ width: '100%', height: '65vh', border: '1px solid #e2e8f0', borderRadius: '10px' }} />
            : isImage
              ? <img src={blobUrl} alt={doc.title} style={{ maxWidth: '100%', borderRadius: '10px', border: '1px solid #e2e8f0' }} />
              : <span style={{ fontSize: '13px', color: '#64748b' }}>Preview is not available for this file type. Use Download to open it.</span>)}
        </div>
      </div>
    </div>
  )
}

const EXT_BY_TYPE = {
  'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
}

/* Fetches a stored document through the admin-protected API and saves it to disk. */
async function downloadDocument(doc, candidateName) {
  const blob = await apiRequest(doc.viewPath, { method: 'GET', responseType: 'blob', quietStatuses: [404] })
  const toWords = (val) => String(val || '').trim().split(/[^a-z0-9]+/i).filter(Boolean)
  const toPascalCase = (val) => toWords(val).map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join('')
  const toCamelCase = (val) => toWords(val).map((w, i) => (i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase())).join('')
  const candidatePart = toPascalCase(candidateName)
  const docPart = toCamelCase(doc.title) || 'document'
  const fileName = `${candidatePart ? `${candidatePart}_` : ''}${docPart}_Jobbox${EXT_BY_TYPE[blob.type] || ''}`
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/* ───────────── field definitions ───────────── */
const GENDERS = ['Male', 'Female', 'Prefer_Not_To_Say']
const NOTICE = ['Immediate', '15 Days', '30 Days', '60 Days', '90 Days']

const PERSONAL_FIELDS = [
  { key: 'fullName', label: 'Full name', required: true },
  { key: 'role', label: 'Trade / Job title' },
  { key: 'email', label: 'Email', type: 'email' },
  { key: 'countryCode', label: 'Country code' },
  { key: 'mobileNumber', label: 'Mobile number' },
  { key: 'dateOfBirth', label: 'Date of birth', type: 'date' },
  { key: 'gender', label: 'Gender', type: 'select', options: GENDERS },
  { key: 'nationality', label: 'Nationality' },
  { key: 'currentCity', label: 'Current city' },
  { key: 'currentState', label: 'Current state' },
  { key: 'pincode', label: 'Pincode', hint: '4–10 digits' },
  { key: 'totalExperienceYears', label: 'Total experience (years)', type: 'number' },
  { key: 'expectedSalary', label: 'Expected salary', type: 'number' },
  { key: 'noticePeriod', label: 'Notice period', type: 'select', options: NOTICE },
  { key: 'currentlyAvailableForWork', label: 'Currently available for work', type: 'checkbox' },
  { key: 'availableIn', label: 'Available in', hint: 'Required when not currently available' },
  { key: 'newsletterOptIn', label: 'Newsletter opt-in', type: 'checkbox' },
  { key: 'about', label: 'About (short headline)', type: 'textarea', full: true },
  { key: 'professionalSummary', label: 'Professional summary', type: 'textarea', full: true },
]

const ITI_FIELDS = [
  { key: 'primaryTrade', label: 'Primary trade', required: true },
  { key: 'itiCertified', label: 'ITI certified', type: 'checkbox' },
  { key: 'itiTrade', label: 'ITI trade' },
  { key: 'itiMarks', label: 'ITI marks' },
  { key: 'itiCollege', label: 'ITI college' },
]

const SECTIONS = {
  'work-experience': {
    title: 'Work experience', idKey: 'workId',
    blank: { jobTitle: '', companyName: '', workLocation: '', noticePeriod: '', startDate: '', endDate: '', isCurrent: false, jobDescription: '', isOffshore: false },
    fields: [
      { key: 'jobTitle', label: 'Job title', required: true },
      { key: 'companyName', label: 'Company', required: true },
      { key: 'workLocation', label: 'Location' },
      { key: 'noticePeriod', label: 'Notice period', type: 'select', options: NOTICE },
      { key: 'startDate', label: 'Start date', type: 'date', required: true },
      { key: 'endDate', label: 'End date', type: 'date', hint: 'Leave empty if current' },
      { key: 'isCurrent', label: 'Currently working here', type: 'checkbox' },
      { key: 'isOffshore', label: 'Offshore / abroad', type: 'checkbox' },
      { key: 'jobDescription', label: 'Description', type: 'textarea', full: true },
    ],
    summary: (i) => [i.jobTitle, i.companyName].filter(Boolean).join(' · '),
    sub: (i) => `${i.startDate || '?'} → ${i.isCurrent ? 'Present' : (i.endDate || '?')}`,
    toBody: (v) => ({ ...v, endDate: v.isCurrent ? null : (v.endDate || null) }),
  },
  education: {
    title: 'Education', idKey: 'educationId',
    blank: { qualificationDegree: '', instituteName: '', passoutYear: '', yearDetails: '', certificateNumber: '' },
    fields: [
      { key: 'qualificationDegree', label: 'Qualification / degree', required: true },
      { key: 'instituteName', label: 'Institute / board' },
      { key: 'passoutYear', label: 'Passout year', type: 'number' },
      { key: 'certificateNumber', label: 'Certificate number' },
      { key: 'yearDetails', label: 'Year details', full: true },
    ],
    summary: (i) => i.qualificationDegree,
    sub: (i) => [i.instituteName, i.passoutYear].filter(Boolean).join(' · '),
    toBody: (v) => ({ ...v, passoutYear: v.passoutYear === '' || v.passoutYear == null ? null : Number(v.passoutYear) }),
  },
  skills: {
    title: 'Skills', idKey: 'skillId',
    blank: { skillName: '', proficiencyLevel: '', yearsOfExperience: '' },
    fields: [
      { key: 'skillName', label: 'Skill', required: true },
      { key: 'proficiencyLevel', label: 'Proficiency', type: 'select', options: ['Beginner', 'Intermediate', 'Expert'] },
      { key: 'yearsOfExperience', label: 'Years of experience', type: 'number' },
    ],
    summary: (i) => i.skillName,
    sub: (i) => [i.proficiencyLevel, i.yearsOfExperience != null ? `${i.yearsOfExperience} yrs` : null].filter(Boolean).join(' · '),
    toBody: (v) => ({ ...v, yearsOfExperience: v.yearsOfExperience === '' || v.yearsOfExperience == null ? null : Number(v.yearsOfExperience) }),
  },
  languages: {
    title: 'Languages', idKey: 'skillId',
    blank: { languageName: '', proficiencyLevel: 'Conversational', canRead: true, canWrite: false, canSpeak: true },
    fields: [
      { key: 'languageName', label: 'Language', required: true },
      { key: 'proficiencyLevel', label: 'Proficiency', type: 'select', options: ['Native', 'Professional', 'Conversational', 'Basic'], required: true },
      { key: 'canRead', label: 'Can read', type: 'checkbox' },
      { key: 'canWrite', label: 'Can write', type: 'checkbox' },
      { key: 'canSpeak', label: 'Can speak', type: 'checkbox' },
    ],
    summary: (i) => i.languageName,
    sub: (i) => [i.proficiencyLevel, [i.canRead && 'Read', i.canWrite && 'Write', i.canSpeak && 'Speak'].filter(Boolean).join('/')].filter(Boolean).join(' · '),
    toBody: (v) => v,
  },
}

/* Reusable add / edit / delete list for one profile section */
function EditableList({ sectionKey, items, onSave, onDelete }) {
  const cfg = SECTIONS[sectionKey]
  const [editing, setEditing] = useState(null) // null | 'new' | itemId
  const [form, setForm] = useState({})
  const [busy, setBusy] = useState(false)

  const change = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const startNew = () => { setForm({ ...cfg.blank }); setEditing('new') }
  const startEdit = (item) => {
    const v = {}
    Object.keys(cfg.blank).forEach((k) => { v[k] = item[k] ?? cfg.blank[k] })
    setForm(v); setEditing(item[cfg.idKey])
  }

  const save = async () => {
    const missing = cfg.fields.find((f) => f.required && !String(form[f.key] ?? '').trim())
    if (missing) { onSave.invalid(`${missing.label} is required.`); return }
    setBusy(true)
    const ok = await onSave(sectionKey, editing === 'new' ? null : editing, cfg.toBody(form))
    setBusy(false)
    if (ok) setEditing(null)
  }

  return (
    <Card
      title={cfg.title}
      action={editing === null && <button style={btn(GOLD)} onClick={startNew}>+ Add</button>}
    >
      {items.length === 0 && editing === null && (
        <p style={{ color: '#94a3b8', fontSize: '13px', margin: 0 }}>Nothing added yet.</p>
      )}

      {items.map((item) => (
        editing === item[cfg.idKey] ? null : (
          <div key={item[cfg.idKey]} style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px',
            padding: '10px 0', borderBottom: '1px solid #f1f5f9',
          }}>
            <div>
              <div style={{ fontWeight: 600, color: NAVY, fontSize: '14px' }}>{cfg.summary(item)}</div>
              <div style={{ fontSize: '12px', color: '#64748b' }}>{cfg.sub(item)}</div>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
              <button style={btn('#fff', NAVY, '#cbd5e1')} onClick={() => startEdit(item)}>Edit</button>
              <button style={btn('#fff', '#c62828', '#ef9a9a')} onClick={() => onDelete(sectionKey, item[cfg.idKey])}>Delete</button>
            </div>
          </div>
        )
      ))}

      {editing !== null && (
        <div style={{ marginTop: '14px', padding: '16px', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
          <FieldGrid fields={cfg.fields} values={form} onChange={change} />
          <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
            <button style={btn(GOLD)} disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
            <button style={btn('#fff', '#475569', '#cbd5e1')} onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </div>
      )}
    </Card>
  )
}

/* ───────────── page ───────────── */
export default function CandidateEditPage({ searchParams }) {
  const resolved = use(searchParams)
  const [candidateId, setCandidateId] = useState(resolved?.id || null)

  const [profile, setProfile] = useState(null)
  const [documents, setDocuments] = useState([])
  const [resume, setResume] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('personal')
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' })

  const [personal, setPersonal] = useState({})
  const [iti, setIti] = useState({})
  const [disability, setDisability] = useState({ hasDisability: false, disabilityNote: '' })
  const [savingKey, setSavingKey] = useState('')
  const [viewingDoc, setViewingDoc] = useState(null)

  const showToast = (message, type = 'success') => setToast({ show: true, message, type })

  useEffect(() => {
    if (!toast.show) return
    const t = setTimeout(() => setToast((p) => ({ ...p, show: false })), 4000)
    return () => clearTimeout(t)
  }, [toast.show])

  // id fallback for "?<guid>" style links (same as the details page)
  useEffect(() => {
    if (candidateId || typeof window === 'undefined') return
    const s = window.location.search
    if (s.startsWith('?')) {
      const first = s.substring(1).split('&')[0]
      setCandidateId(first && !first.includes('=') ? first : new URLSearchParams(s).get('id'))
    }
  }, [candidateId])

  const load = useCallback(async (id) => {
    try {
      const [full, detail] = await Promise.all([
        candidateService.getFullProfile(id),
        candidateService.getCandidateById(id),
      ])
      setProfile(full)
      setDocuments((detail?.data || detail)?.documents || [])
      setResume((detail?.data || detail)?.resume || null)

      const p = full.personalInfo || {}
      setPersonal({
        ...p,
        dateOfBirth: toDateInput(p.dateOfBirth ?? p.dob),
        totalExperienceYears: p.totalExperienceYears ?? 0,
        expectedSalary: p.expectedSalary ?? '',
      })
      setIti({
        primaryTrade: full.itiInfo?.primaryTrade || p.primaryTrade || '',
        itiCertified: !!full.itiInfo?.itiCertified,
        itiTrade: full.itiInfo?.itiTrade || '',
        itiMarks: full.itiInfo?.itiMarks || '',
        itiCollege: full.itiInfo?.itiCollege || '',
      })
      setDisability({
        hasDisability: !!full.disability?.disabilityStatus,
        disabilityNote: full.disability?.disabilityNote || '',
      })
    } catch (err) {
      showToast(err.message || 'Failed to load candidate profile', 'error')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (candidateId && candidateId !== 'undefined') load(candidateId)
    else setLoading(false)
  }, [candidateId, load])

  const run = async (key, fn, okMsg) => {
    setSavingKey(key)
    try {
      await fn()
      showToast(okMsg)
      await load(candidateId)
      return true
    } catch (err) {
      // backend returns { success:false, message } on validation problems
      showToast(err.data?.message || err.message || 'Save failed', 'error')
      return false
    } finally {
      setSavingKey('')
    }
  }

  const savePersonal = () => {
    const body = {
      fullName: personal.fullName,
      role: personal.role || null,
      dateOfBirth: personal.dateOfBirth || null,
      gender: personal.gender || null,
      email: personal.email || null,
      countryCode: personal.countryCode || null,
      mobileNumber: personal.mobileNumber || null,
      currentCity: personal.currentCity ?? null,
      currentState: personal.currentState ?? null,
      pincode: personal.pincode || null,
      professionalSummary: personal.professionalSummary ?? null,
      about: personal.about ?? null,
      noticePeriod: personal.noticePeriod || null,
      totalExperienceYears: Number(personal.totalExperienceYears) || 0,
      expectedSalary: personal.expectedSalary === '' || personal.expectedSalary == null ? null : Number(personal.expectedSalary),
      nationality: personal.nationality || null,
      currentlyAvailableForWork: !!personal.currentlyAvailableForWork,
      availableIn: personal.availableIn || null,
      newsletterOptIn: !!personal.newsletterOptIn,
      // keep the existing trade category / sub-trade attached
      tradeCategoryId: personal.tradeCategoryId || null,
      subTradeId: personal.subTradeId || null,
    }
    return run('personal', () => candidateService.updatePersonalInfo(candidateId, body), 'Personal info updated.')
  }

  const saveSection = async (section, itemId, body) =>
    run(section,
      () => itemId
        ? candidateService.updateSectionItem(candidateId, section, itemId, body)
        : candidateService.addSectionItem(candidateId, section, body),
      'Saved.')
  saveSection.invalid = (msg) => showToast(msg, 'error')

  const deleteSection = (section, itemId) => {
    if (!window.confirm('Delete this entry?')) return
    return run(section, () => candidateService.deleteSectionItem(candidateId, section, itemId), 'Deleted.')
  }

  const pickFile = (accept, handler) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = accept
    input.onchange = () => { if (input.files?.[0]) handler(input.files[0]) }
    input.click()
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80vh', flexDirection: 'column', gap: '15px' }}>
        <div className="spinner-border text-warning" role="status" style={{ width: '3rem', height: '3rem' }} />
        <h5 style={{ color: NAVY, fontWeight: 600 }}>Loading Candidate Profile...</h5>
      </div>
    )
  }

  if (!profile) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80vh', flexDirection: 'column', gap: '15px' }}>
        <h4 style={{ color: NAVY, fontWeight: 600 }}>Candidate Profile Not Found</h4>
        <Link href="/admin/candidates" style={btn(GOLD)}>Back to Candidates</Link>
      </div>
    )
  }

  const TABS = [
    ['personal', 'Personal'],
    ['work-experience', 'Work experience'],
    ['education', 'Education'],
    ['skills', 'Skills & languages'],
    ['documents', 'Resume & documents'],
  ]

  const personalChange = (k, v) => setPersonal((p) => ({ ...p, [k]: v }))
  const photo = personal.profilePhotoUrl

  return (
    <>
      <div className="box-heading">
        <div className="box-title">
          <h3 className="mb-5">Edit Candidate Profile</h3>
          <p className="font-sm color-text-paragraph-2">
            Changes are saved per section, apply immediately to the candidate&apos;s profile and are recorded in the audit log.
          </p>
        </div>
        <Breadcrumb
          items={[
            { label: 'Admin', href: '/admin/dashboard' },
            { label: 'Candidates', href: '/admin/candidates' },
            { label: personal.fullName || 'Candidate', href: `/admin/candidates/candidateDetails?id=${candidateId}` },
            { label: 'Edit' },
          ]}
        />
      </div>

      {toast.show && (
        <div style={{
          position: 'fixed', top: 20, right: 20, zIndex: 10000, padding: '12px 18px', borderRadius: '10px',
          color: '#fff', fontWeight: 600, fontSize: '14px', boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
          background: toast.type === 'error' ? '#c62828' : '#2e7d32',
        }}>
          {toast.message}
        </div>
      )}

      <div className="section-box mt-20">
        {/* tabs */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
          {TABS.map(([k, label]) => (
            <button key={k} onClick={() => setTab(k)} style={{
              ...btn(tab === k ? NAVY : '#fff', tab === k ? '#fff' : NAVY, tab === k ? NAVY : '#cbd5e1'),
            }}>{label}</button>
          ))}
          <Link href={`/admin/candidates/candidateDetails?id=${candidateId}`} style={{ ...btn('#fff', '#475569', '#cbd5e1'), marginLeft: 'auto', textDecoration: 'none' }}>
            ← Back to profile
          </Link>
        </div>

        {tab === 'personal' && (
          <>
            <Card title="Profile photo">
              <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
                <img
                  src={photo || '/assets/imgs/page/candidates/candidate-profile.png'}
                  alt="profile" style={{ width: 90, height: 90, borderRadius: '50%', objectFit: 'cover' }}
                />
                <button style={btn(GOLD)} disabled={savingKey === 'photo'}
                  onClick={() => pickFile('image/jpeg,image/png,image/webp', (f) =>
                    run('photo', () => candidateService.uploadPhoto(candidateId, f), 'Photo updated.'))}>
                  Upload new photo
                </button>
                {photo && (
                  <button style={btn('#fff', '#c62828', '#ef9a9a')}
                    onClick={() => run('photo', () => candidateService.deletePhoto(candidateId), 'Photo removed.')}>
                    Remove
                  </button>
                )}
                <span style={{ fontSize: '12px', color: '#94a3b8' }}>JPEG / PNG / WebP, max 5 MB</span>
              </div>
            </Card>

            <Card title="Personal information">
              <FieldGrid fields={PERSONAL_FIELDS} values={personal} onChange={personalChange} />
              <div style={{ marginTop: '18px' }}>
                <button style={btn(GOLD)} disabled={savingKey === 'personal'} onClick={savePersonal}>
                  {savingKey === 'personal' ? 'Saving…' : 'Save personal info'}
                </button>
              </div>
            </Card>

            <Card title="ITI information">
              <FieldGrid fields={ITI_FIELDS} values={iti} onChange={(k, v) => setIti((p) => ({ ...p, [k]: v }))} />
              <div style={{ marginTop: '18px' }}>
                <button style={btn(GOLD)} disabled={savingKey === 'iti'}
                  onClick={() => run('iti', () => candidateService.updateItiInfo(candidateId, iti), 'ITI info updated.')}>
                  {savingKey === 'iti' ? 'Saving…' : 'Save ITI info'}
                </button>
              </div>
            </Card>

            <Card title="Disability">
              <FieldGrid
                fields={[
                  { key: 'hasDisability', label: 'Has a disability', type: 'checkbox' },
                  { key: 'disabilityNote', label: 'Note', type: 'textarea', full: true },
                ]}
                values={disability}
                onChange={(k, v) => setDisability((p) => ({ ...p, [k]: v }))}
              />
              <div style={{ marginTop: '18px' }}>
                <button style={btn(GOLD)} disabled={savingKey === 'disability'}
                  onClick={() => run('disability', () => candidateService.updateDisability(candidateId, {
                    hasDisability: disability.hasDisability,
                    disabilityNote: disability.hasDisability ? disability.disabilityNote : null,
                  }), 'Disability details updated.')}>
                  {savingKey === 'disability' ? 'Saving…' : 'Save'}
                </button>
              </div>
            </Card>
          </>
        )}

        {tab === 'work-experience' && (
          <EditableList sectionKey="work-experience" items={profile.workExperience || []}
            onSave={saveSection} onDelete={deleteSection} />
        )}

        {tab === 'education' && (
          <EditableList sectionKey="education" items={profile.education || []}
            onSave={saveSection} onDelete={deleteSection} />
        )}

        {tab === 'skills' && (
          <>
            <EditableList sectionKey="skills" items={profile.skills || []}
              onSave={saveSection} onDelete={deleteSection} />
            <EditableList sectionKey="languages" items={profile.languages || []}
              onSave={saveSection} onDelete={deleteSection} />
          </>
        )}

        {tab === 'documents' && (
          <>
            <Card title="Resume (original CV recruiters receive)">
              {resume ? (
                <div style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap',
                  padding: '10px 0', marginBottom: '12px', borderBottom: '1px solid #f1f5f9',
                }}>
                  <div>
                    <div style={{ fontWeight: 600, color: NAVY, fontSize: '14px' }}>Resume</div>
                    <div style={{ fontSize: '12px', color: '#64748b' }}>
                      Uploaded {resume.uploadedOn}{resume.parsedName ? ` · Name on CV: ${resume.parsedName}` : ''}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                    <button style={btn('#fff', NAVY, '#cbd5e1')}
                      onClick={() => setViewingDoc({ title: 'Resume', uploadedOn: resume.uploadedOn, viewPath: resume.viewPath })}>View</button>
                    <button style={btn('#fff', '#1D4ED8', '#bfdbfe')}
                      onClick={() => downloadDocument({ title: 'Resume', viewPath: resume.viewPath }, personal.fullName)
                        .catch(() => showToast('Unable to download this resume.', 'error'))}>Download</button>
                  </div>
                </div>
              ) : (
                <p style={{ color: '#94a3b8', fontSize: '13px', marginTop: 0 }}>No resume uploaded.</p>
              )}
              <p style={{ fontSize: '12px', color: '#94a3b8', marginTop: 0 }}>
                Uploading a resume reads it and fills the candidate&apos;s skills, education, work history and languages, exactly as when the candidate uploads it. The name on the CV must match the candidate&apos;s name.
              </p>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                <button style={btn(GOLD)} disabled={savingKey === 'resume'}
                  onClick={() => pickFile('.pdf,.doc,.docx,image/jpeg,image/png', (f) =>
                    run('resume', () => candidateService.uploadResume(candidateId, f), 'Resume uploaded.'))}>
                  {savingKey === 'resume' ? 'Reading CV…' : (resume ? 'Upload / replace resume' : 'Upload resume')}
                </button>
                <button style={btn('#fff', '#c62828', '#ef9a9a')}
                  onClick={() => window.confirm('Delete the uploaded resume?') &&
                    run('resume', () => candidateService.deleteResume(candidateId), 'Resume deleted.')}>
                  Delete resume
                </button>
              </div>
            </Card>

            <Card
              title="Documents"
              action={
                <button style={btn(GOLD)} disabled={savingKey === 'doc'}
                  onClick={() => pickFile('.pdf,image/jpeg,image/png', (f) =>
                    run('doc', () => candidateService.uploadDocument(candidateId, f), 'Document uploaded.'))}>
                  + Upload document
                </button>
              }
            >
              <p style={{ fontSize: '12px', color: '#94a3b8', marginTop: 0 }}>
                Uploaded documents are read automatically and must carry the candidate&apos;s name, as when the candidate uploads them.
              </p>
              {documents.length === 0 && <p style={{ color: '#94a3b8', fontSize: '13px', margin: 0 }}>No documents uploaded.</p>}
              {documents.map((d) => (
                <div key={d.docId} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '10px 0', borderBottom: '1px solid #f1f5f9',
                }}>
                  <div>
                    <div style={{ fontWeight: 600, color: NAVY, fontSize: '14px' }}>{d.title}</div>
                    <div style={{ fontSize: '12px', color: '#64748b' }}>Uploaded {d.uploadedOn} · {d.verificationStatus}</div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                    <button style={btn('#fff', NAVY, '#cbd5e1')} onClick={() => setViewingDoc(d)}>View</button>
                    <button style={btn('#fff', '#1D4ED8', '#bfdbfe')}
                      onClick={() => downloadDocument(d, personal.fullName).catch(() => showToast('Unable to download this document.', 'error'))}>
                      Download
                    </button>
                    <button style={btn('#fff', '#c62828', '#ef9a9a')}
                      onClick={() => window.confirm('Delete this document?') &&
                        run('doc', () => candidateService.deleteDocument(candidateId, d.docId), 'Document deleted.')}>
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </Card>
          </>
        )}
      </div>

      {viewingDoc && <DocumentViewer doc={viewingDoc} candidateName={personal.fullName} onClose={() => setViewingDoc(null)} />}

      <Footer />
    </>
  )
}