import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import {
  Link,
  Navigate,
  useBlocker,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogButton,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  createReport,
  publishReport,
  saveReport,
  type ReportContent,
  type ReportContribution,
  type ReportGroupDetail,
} from './api'
import { monthLabel, validPeriod, type ReportBasePath } from './format'
import {
  useReportGroup,
  useReportGroupOptions,
  useReportMutation,
} from './hooks'
import {
  AttendanceSummary,
  ReportError,
  ReportLoading,
  ReportPanel,
} from './ReportShared'
import { ReportSelectionFields } from './ReportSelectionFields'
import { ApiError } from '@/services/api-client'
import { ReportStudentNotes } from './ReportStudentNotes'
import { ReportStudentNotesScreen } from './ReportStudentNotesScreen'

const reportContentFields = [
  {
    key: 'material',
    label: 'Materi pembelajaran bulan ini',
    required: true,
  },
  {
    key: 'progress',
    label: 'Perkembangan & penguasaan konsep',
    required: true,
  },
  {
    key: 'followUp',
    label: 'Hal yang perlu ditingkatkan & tindak lanjut',
    required: true,
  },
  {
    key: 'parentNote',
    label: 'Catatan untuk orang tua (opsional)',
    required: false,
  },
] as const

type ReportFormContentProps = {
  basePath: ReportBasePath
  attendancePlacement?: 'top' | 'sidebar'
  flow?: { step: 'group' | 'notes'; onContinue: () => void }
  renderHeading?: (
    title: string,
    period: string,
    description?: string,
  ) => ReactNode
}

export function ReportFormContent({
  basePath,
  attendancePlacement = 'sidebar',
  flow,
  renderHeading,
}: ReportFormContentProps) {
  const { groupId: routeGroupId = '' } = useParams()
  const [params] = useSearchParams()
  const period = validPeriod(params.get('period'))
  const options = useReportGroupOptions(period, !routeGroupId)
  const groupId = routeGroupId || options.data?.pages[0]?.data[0]?.id || ''
  const query = useReportGroup(groupId, period)
  const navigate = useNavigate()
  const [editorReset, setEditorReset] = useState(0)
  const [reloading, setReloading] = useState(false)
  if (!routeGroupId && groupId)
    return (
      <Navigate
        replace
        to={basePath + '/' + groupId + '/edit?period=' + period}
      />
    )
  if (!groupId && !options.isPending)
    return (
      <>
        {renderHeading?.('Buat Laporan Kelompok', period)}
        <ReportPanel
          title="Kelompok & periode"
          description="Pilih periode yang memiliki sesi belajar."
        >
          <div className="lr-fields">
            <ReportSelectionFields
              period={period}
              onChange={(id, month) => {
                void navigate(
                  basePath +
                    (id ? '/' + id + '/edit' : '/new') +
                    '?period=' +
                    month,
                )
              }}
            />
          </div>
          {options.isError ? (
            <ReportError
              error={options.error}
              retry={() => void options.refetch()}
            />
          ) : (
            <p className="lr-help">
              Belum ada kelompok dengan sesi pada periode ini. Pilih bulan lain
              atau tambahkan sesi melalui menu Jadwal.
            </p>
          )}
        </ReportPanel>
      </>
    )
  if (!query.data)
    return (
      <>
        {query.isError ? (
          <ReportPanel
            title="Kelompok & periode"
            description="Pilih kelompok yang tersedia pada periode laporan."
          >
            <div className="lr-fields">
              <ReportSelectionFields
                period={period}
                onChange={(id, month) => {
                  void navigate(
                    basePath +
                      (id ? '/' + id + '/edit' : '/new') +
                      '?period=' +
                      month,
                  )
                }}
              />
            </div>
            <ReportError
              error={query.error}
              retry={() => void query.refetch()}
            />
          </ReportPanel>
        ) : (
          <ReportLoading />
        )}
      </>
    )
  const group = query.data
  const reload = () => {
    if (reloading) return
    setReloading(true)
    void query
      .refetch()
      .then((result) => {
        if (!result.isError) setEditorReset((value) => value + 1)
      })
      .finally(() => setReloading(false))
  }
  return (
    <>
      {query.isError ? (
        <ReportError error={query.error} retry={() => void query.refetch()} />
      ) : null}
      <ReportEditor
        key={
          groupId +
          ':' +
          period +
          ':' +
          (params.get('tutor') ?? '') +
          ':' +
          editorReset
        }
        basePath={basePath}
        attendancePlacement={attendancePlacement}
        flow={flow}
        renderHeading={renderHeading}
        group={group}
        tutorId={params.get('tutor')}
        onReload={reload}
        reloading={reloading}
      />
    </>
  )
}
function ReportEditor({
  group,
  tutorId,
  onReload,
  reloading,
  basePath,
  attendancePlacement,
  flow,
  renderHeading,
}: ReportFormContentProps & {
  group: ReportGroupDetail
  tutorId: string | null
  onReload: () => void
  reloading: boolean
}) {
  // Preserve the editing baseline when a background refresh observes a publication.
  const [initial] = useState(
    () =>
      group.contributions.find((c) => c.tutorId === tutorId && c.canEdit) ??
      group.contributions.find((c) => c.canEdit),
  )
  const current = group.contributions.find(
    (c) => c.tutorId === initial?.tutorId,
  )
  const selected =
    initial && (initial.draft || !initial.published)
      ? {
          ...initial,
          live: current?.live ?? initial.live,
          attendance: current?.attendance ?? initial.attendance,
        }
      : current
  const period = group.period
  const navigate = useNavigate()
  return selected && (selected.draft || !selected.published) ? (
    <ReportForm
      basePath={basePath}
      attendancePlacement={attendancePlacement}
      flow={flow}
      renderHeading={renderHeading}
      group={group}
      contribution={selected}
      onReload={onReload}
      reloading={reloading}
    />
  ) : (
    <>
      {renderHeading?.(group.name, period, monthLabel(period))}
      <ReportPanel
        title="Kelompok & periode"
        description="Pilih kelompok, periode, dan tentor di dalam form."
      >
        <div className="lr-fields">
          <ReportSelectionFields
            group={group}
            period={period}
            tutorId={selected?.tutorId}
            onChange={(id, month, tutor) => {
              void navigate(
                basePath +
                  '/' +
                  id +
                  '/edit?period=' +
                  month +
                  (tutor ? '&tutor=' + tutor : ''),
              )
            }}
          />
        </div>
        <p className="lr-help">
          {selected?.published
            ? 'Laporan tentor ini sudah terbit. Admin dapat membuka revisi melalui detail laporan.'
            : 'Tidak ada penugasan tentor yang dapat Anda isi pada periode ini.'}
        </p>
        <Button asChild variant="outline">
          <Link to={basePath + '/' + group.id + '?period=' + period}>
            Lihat detail laporan
          </Link>
        </Button>
      </ReportPanel>
    </>
  )
}
function ReportForm({
  group,
  contribution,
  onReload,
  reloading,
  basePath,
  attendancePlacement,
  flow,
  renderHeading,
}: ReportFormContentProps & {
  group: ReportGroupDetail
  contribution: ReportContribution
  onReload: () => void
  reloading: boolean
}) {
  const draft = contribution.draft
  const [content, setContent] = useState<ReportContent>(
    () =>
      draft?.content ?? {
        material: '',
        progress: '',
        followUp: '',
        parentNote: '',
      },
  )
  const [notes, setNotes] = useState(() => draft?.notes ?? [])
  const [version, setVersion] = useState(contribution.version)
  const [reportId, setReportId] = useState(contribution.id)
  const [baseline, setBaseline] = useState(() =>
    JSON.stringify({
      content: draft?.content ?? {
        material: '',
        progress: '',
        followUp: '',
        parentNote: '',
      },
      notes: draft?.notes ?? [],
    }),
  )
  const [pendingNote, setPendingNote] = useState(false)
  const [validation, setValidation] = useState('')
  const [publishConfirmationOpen, setPublishConfirmationOpen] = useState(false)
  const [touchedFields, setTouchedFields] = useState<
    Partial<Record<keyof ReportContent, boolean>>
  >({})
  const [saved, setSaved] = useState(false)
  const safeLeave = useRef(false)
  const mounted = useRef(true)
  const formRef = useRef<HTMLFormElement>(null)
  const step = flow?.step
  useEffect(() => {
    if (!step) return
    formRef.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [step])
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const navigate = useNavigate()
  const serialized = JSON.stringify({ content, notes })
  const dirty = serialized !== baseline || pendingNote
  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    const currentParams = new URLSearchParams(currentLocation.search)
    const nextParams = new URLSearchParams(nextLocation.search)
    if (flow) {
      currentParams.delete('step')
      nextParams.delete('step')
    }
    currentParams.sort()
    nextParams.sort()
    return (
      !safeLeave.current &&
      dirty &&
      (currentLocation.pathname !== nextLocation.pathname ||
        currentParams.toString() !== nextParams.toString())
    )
  })
  useEffect(() => {
    if (!dirty) return
    const handler = (event: BeforeUnloadEvent) => {
      if (!safeLeave.current) {
        event.preventDefault()
        event.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [dirty])
  const mutation = useReportMutation(async (intent: 'save' | 'publish') => {
    let id = reportId
    let saveVersion = version
    if (!id) {
      const created = await createReport({
        studyGroupId: group.id,
        period: group.period,
        tutorId: contribution.tutorId,
      })
      if (created.version !== 1)
        throw new ApiError('Laporan telah berubah. Muat ulang data.', 409)
      id = created.id
      saveVersion = created.version
      setReportId(id)
      setVersion(saveVersion)
    }
    const result = await saveReport({
      id,
      version: saveVersion,
      ...content,
      notes,
    })
    setVersion(result.version)
    setBaseline(serialized)
    setSaved(true)
    const submitted =
      intent === 'publish' ? await publishReport(result) : result
    if (mounted.current && (intent === 'publish' || step === 'notes')) {
      safeLeave.current = true
      void navigate(basePath + '/' + group.id + '?period=' + group.period)
    }
    return submitted
  })
  const students = [
    ...new Map(
      (contribution.live?.sessions ?? [])
        .flatMap((s) => s.students)
        .map((student) => [student.id, student]),
    ).values(),
  ]
  const sessions = contribution.live?.sessions ?? []
  const requireAttendance = basePath === '/reports'
  const rosterComplete =
    sessions.length > 0 &&
    sessions.every((session) => session.students.length > 0)
  const attendanceComplete =
    rosterComplete &&
    sessions.every(
      (s) =>
        s.status === 'completed' &&
        s.students.every((student) => student.status !== null),
    )
  const requiredContentComplete = reportContentFields.every(
    (field) => !field.required || Boolean(content[field.key].trim()),
  )
  const publishable =
    requiredContentComplete &&
    (requireAttendance ? attendanceComplete : rosterComplete)
  const publicationHelp =
    requireAttendance && !attendanceComplete
      ? 'Lengkapi presensi seluruh sesi sebelum menerbitkan.'
      : !rosterComplete
        ? 'Laporan memerlukan sesi dengan daftar siswa untuk terbit.'
        : step !== 'notes'
          ? 'Draft dapat disimpan sebelum seluruh evaluasi diisi.'
          : null
  const draftSaved = saved && !dirty
  function submit(intent: 'save' | 'publish', event?: FormEvent) {
    event?.preventDefault()
    if (
      mutation.isPending ||
      reloading ||
      (intent === 'publish' && !publishable)
    )
      return
    if (pendingNote) {
      setValidation(
        'Klik Tambah catatan siswa atau kosongkan catatan yang belum ditambahkan.',
      )
      return
    }
    if (notes.some((note) => !note.note.trim())) {
      setValidation(
        'Isi catatan siswa yang kosong atau hapus catatan tersebut.',
      )
      return
    }
    setValidation('')
    if (intent === 'publish') {
      setPublishConfirmationOpen(true)
      return
    }
    setSaved(false)
    mutation.mutate('save')
  }
  function confirmPublication() {
    if (mutation.isPending || reloading || !publishable) return
    setPublishConfirmationOpen(false)
    setSaved(false)
    mutation.mutate('publish')
  }
  function move(groupId: string, period: string, tutorId?: string) {
    void navigate(
      basePath +
        '/' +
        groupId +
        '/edit?period=' +
        period +
        (tutorId ? '&tutor=' + tutorId : ''),
    )
  }
  const attendanceSummary = (
    <ReportPanel
      title="Ringkasan Presensi"
      description={'Rekap sesi tentor selama ' + monthLabel(group.period)}
    >
      <AttendanceSummary value={contribution.attendance} />
    </ReportPanel>
  )
  return (
    <form
      ref={formRef}
      tabIndex={flow ? -1 : undefined}
      aria-label={
        flow
          ? step === 'notes'
            ? 'Langkah 2 dari 2: Catatan per siswa'
            : 'Langkah 1 dari 2: Evaluasi kelompok'
          : undefined
      }
      aria-busy={mutation.isPending || reloading}
      onSubmit={(event) => {
        if (flow?.step === 'group') {
          event.preventDefault()
          if (!mutation.isPending && !reloading && requiredContentComplete)
            flow.onContinue()
        } else submit('save', event)
      }}
    >
      {flow ? (
        <p className="mb-4 text-xs font-semibold text-muted-foreground">
          {step === 'notes'
            ? 'Langkah 2 dari 2 · Catatan per siswa'
            : 'Langkah 1 dari 2 · Evaluasi kelompok'}
        </p>
      ) : null}
      {renderHeading?.(
        contribution.revising
          ? 'Revisi Laporan Kelompok'
          : 'Buat Laporan Kelompok',
        group.period,
        'Isi evaluasi untuk seluruh anggota kelompok dalam satu formulir.',
      )}
      {attendancePlacement === 'top' && step !== 'notes' ? (
        <div className="mb-5">{attendanceSummary}</div>
      ) : null}
      <div hidden={step === 'notes'}>
        <div className="lr-columns">
          <ReportPanel
            title="Kelompok & periode"
            description={
              basePath === '/tutor/reports'
                ? 'Isi evaluasi pembelajaran kelompok.'
                : 'Lengkapi kelompok, periode, dan evaluasi.'
            }
          >
            <fieldset
              disabled={mutation.isPending || reloading}
              className="lr-fields"
            >
              {basePath === '/tutor/reports' ? (
                <dl className="lr-fields [&_dt]:text-xs [&_dt]:text-muted-foreground [&_dd]:mt-1 [&_dd]:font-medium [&_dd]:[overflow-wrap:anywhere]">
                  <div>
                    <dt>Kelompok belajar</dt>
                    <dd>{group.name}</dd>
                  </div>
                  <div>
                    <dt>Periode laporan</dt>
                    <dd>{monthLabel(group.period)}</dd>
                  </div>
                  <div>
                    <dt>Tentor pengisi laporan</dt>
                    <dd>{contribution.tutorName}</dd>
                  </div>
                </dl>
              ) : (
                <>
                  <ReportSelectionFields
                    group={group}
                    period={group.period}
                    tutorId={contribution.tutorId}
                    onChange={move}
                  />
                  <p className="lr-help">
                    {students.length} siswa · {contribution.live?.subject} ·{' '}
                    {sessions.length} pertemuan pada {monthLabel(group.period)}
                  </p>
                </>
              )}
              {reportContentFields.map((field) => {
                const isRequired = Boolean(flow) && field.required
                const invalid = Boolean(
                  isRequired &&
                  touchedFields[field.key] &&
                  !content[field.key].trim(),
                )
                const helperId = 'report-' + field.key + '-helper'
                return (
                  <div className="lr-field" key={field.key}>
                    <label htmlFor={'report-' + field.key}>
                      {field.label}
                      {field.required ? (
                        <span className="text-[var(--color-danger)]"> *</span>
                      ) : null}
                    </label>
                    <textarea
                      id={'report-' + field.key}
                      rows={5}
                      maxLength={field.key === 'parentNote' ? 5000 : 10000}
                      aria-required={isRequired || undefined}
                      aria-invalid={invalid || undefined}
                      aria-describedby={invalid ? helperId : undefined}
                      value={content[field.key]}
                      onBlur={() => {
                        if (isRequired)
                          setTouchedFields((current) => ({
                            ...current,
                            [field.key]: true,
                          }))
                      }}
                      onChange={(event) => {
                        setContent((current) => ({
                          ...current,
                          [field.key]: event.target.value,
                        }))
                        setSaved(false)
                      }}
                    />
                    {invalid ? (
                      <p id={helperId} className="lr-field-error">
                        {field.label} wajib diisi.
                      </p>
                    ) : null}
                  </div>
                )
              })}
            </fieldset>
          </ReportPanel>
          {!flow ? (
            <aside className="lr-sidebar">
              <ReportPanel
                title="Catatan per siswa"
                description="Opsional. Catatan khusus hanya disertakan pada PDF siswa yang dituju."
              >
                <ReportStudentNotes
                  students={students}
                  notes={notes}
                  onChange={setNotes}
                  onPendingChange={setPendingNote}
                  disabled={mutation.isPending || reloading}
                />
              </ReportPanel>
              {attendancePlacement === 'sidebar' ? attendanceSummary : null}
            </aside>
          ) : null}
        </div>
      </div>
      {flow ? (
        <div hidden={step !== 'notes'}>
          <ReportStudentNotesScreen
            students={students}
            notes={notes}
            onChange={setNotes}
            onPendingChange={setPendingNote}
            disabled={mutation.isPending || reloading}
          />
        </div>
      ) : null}
      <footer className="lr-form-actions">
        {step === 'group' ? (
          <>
            <p
              id="report-continue-help"
              className="text-xs text-muted-foreground"
            >
              {requiredContentComplete
                ? 'Lanjutkan ke catatan siswa untuk menyimpan draft atau menerbitkan laporan.'
                : 'Lengkapi semua kolom bertanda * untuk melanjutkan.'}
            </p>
            <div className="lr-actions w-full">
              <Button
                type="submit"
                className="w-full"
                disabled={
                  mutation.isPending || reloading || !requiredContentComplete
                }
                aria-describedby="report-continue-help"
              >
                Lanjut
              </Button>
            </div>
          </>
        ) : (
          <>
            {publicationHelp || draftSaved ? (
              <div className="lr-form-status">
                {publicationHelp ? <p>{publicationHelp}</p> : null}
                {draftSaved ? (
                  <p role="status">Draft berhasil disimpan.</p>
                ) : null}
              </div>
            ) : null}
            <div
              className={
                step === 'notes' ? 'lr-actions lr-notes-actions' : 'lr-actions'
              }
            >
              {step !== 'notes' ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={mutation.isPending || reloading}
                  onClick={() => {
                    void navigate(
                      basePath + '/' + group.id + '?period=' + group.period,
                    )
                  }}
                >
                  Batal
                </Button>
              ) : null}
              <Button
                type="submit"
                variant="outline"
                disabled={mutation.isPending || reloading}
              >
                {mutation.isPending ? 'Memproses...' : 'Simpan draft'}
              </Button>
              <Button
                type="button"
                aria-haspopup="dialog"
                disabled={mutation.isPending || reloading || !publishable}
                onClick={() => submit('publish')}
              >
                Terbitkan
              </Button>
            </div>
          </>
        )}
        {validation ? <p role="alert">{validation}</p> : null}
        {mutation.isError ? (
          <ReportError
            error={mutation.error}
            retry={() => {
              if (
                !dirty ||
                window.confirm(
                  'Muat ulang data dan tinggalkan perubahan yang belum disimpan?',
                )
              )
                onReload()
            }}
          />
        ) : null}
      </footer>
      {publishConfirmationOpen ? (
        <Dialog
          title="Terbitkan laporan?"
          size="small"
          initialFocusSelector="[data-cancel-publication]"
          onDismiss={() => setPublishConfirmationOpen(false)}
        >
          <DialogBody>
            <p className="text-sm">
              Laporan periode {monthLabel(group.period)} akan diterbitkan.
              Perubahan setelah laporan terbit memerlukan revisi yang dibuka
              admin.
            </p>
          </DialogBody>
          <DialogFooter>
            <DialogButton
              variant="outline"
              data-cancel-publication
              onClick={() => setPublishConfirmationOpen(false)}
            >
              Batal
            </DialogButton>
            <DialogButton
              disabled={mutation.isPending || reloading || !publishable}
              onClick={confirmPublication}
            >
              Terbitkan laporan
            </DialogButton>
          </DialogFooter>
        </Dialog>
      ) : null}
      {blocker.state === 'blocked' ? (
        <Dialog
          title="Tinggalkan perubahan?"
          description="Ada perubahan laporan yang belum disimpan."
          size="small"
          onDismiss={() => blocker.reset()}
        >
          <DialogBody>
            <p>Perubahan yang belum disimpan akan hilang.</p>
          </DialogBody>
          <DialogFooter>
            <DialogButton variant="outline" onClick={() => blocker.reset()}>
              Tetap mengisi
            </DialogButton>
            <DialogButton onClick={() => blocker.proceed()}>
              Tinggalkan
            </DialogButton>
          </DialogFooter>
        </Dialog>
      ) : null}
    </form>
  )
}
