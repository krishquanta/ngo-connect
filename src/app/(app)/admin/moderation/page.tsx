'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ShieldAlert, Lock, RefreshCw } from 'lucide-react'
import PageHeader from '@/components/layout/PageHeader'
import Button from '@/components/ui/Button'
import { REPORT_STATUSES, type ReportStatus } from '@/lib/chat-validation'
import { formatRelativeTime } from '@/lib/utils'
import toast from 'react-hot-toast'

interface ProfileSummary {
  id: string
  name: string
  username: string
}

interface ReportRow {
  id: string
  message_id: string
  campaign_id: string
  reason: string
  details: string | null
  status: ReportStatus
  created_at: string
  message?: { content: string | null; created_at: string } | null
  reporter?: ProfileSummary | null
  reported?: ProfileSummary | null
}

interface ModerationEventRow {
  id: string
  campaign_id: string
  user_id: string
  rule: string
  category: string
  content_snapshot: string
  created_at: string
  profile?: ProfileSummary | null
}

type LoadState = 'loading' | 'ready' | 'unauthorized' | 'forbidden' | 'error'

const STATUS_BADGE_CLASS: Record<ReportStatus, string> = {
  open: 'bg-[#FEE2E2] text-[#991B1B]',
  reviewing: 'bg-[#FEF3C7] text-[#92400E]',
  resolved: 'bg-[#DCFCE7] text-[#166534]',
  dismissed: 'bg-[#E8E6E1] text-[#5A5854]',
}

export default function ModerationPage() {
  const router = useRouter()
  const [loadState, setLoadState] = useState<LoadState>('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [tab, setTab] = useState<'reports' | 'events'>('reports')
  const [statusFilter, setStatusFilter] = useState<ReportStatus | 'all'>('open')
  const [reports, setReports] = useState<ReportRow[]>([])
  const [events, setEvents] = useState<ModerationEventRow[]>([])
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  const fetchQueue = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/moderation', { cache: 'no-store' })
      if (res.status === 401) {
        setLoadState('unauthorized')
        return
      }
      if (res.status === 403) {
        setLoadState('forbidden')
        return
      }
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErrorMessage(data.error || 'Could not load moderation queue.')
        setLoadState('error')
        return
      }
      setReports(data.reports ?? [])
      setEvents(data.events ?? [])
      setLoadState('ready')
    } catch {
      setErrorMessage('Network error while loading moderation queue.')
      setLoadState('error')
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchQueue()
    }, 0)
    return () => clearTimeout(timer)
  }, [fetchQueue])

  const handleStatusChange = async (reportId: string, nextStatus: ReportStatus) => {
    setUpdatingId(reportId)
    try {
      const res = await fetch('/api/admin/moderation', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportId, status: nextStatus }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error || 'Could not update report status.')
        return
      }
      setReports((prev) =>
        prev.map((r) => (r.id === reportId ? { ...r, status: nextStatus } : r))
      )
      toast.success(`Report marked ${nextStatus}.`)
    } catch {
      toast.error('Network error. Status was not updated.')
    } finally {
      setUpdatingId(null)
    }
  }

  const visibleReports =
    statusFilter === 'all' ? reports : reports.filter((r) => r.status === statusFilter)

  return (
    <div className="min-h-dvh bg-[#F5F4F0] max-w-4xl mx-auto w-full pb-20">
      <PageHeader
        title="Safety Moderation"
        right={
          loadState === 'ready' ? (
            <button
              type="button"
              onClick={() => {
                setLoadState('loading')
                void fetchQueue()
              }}
              className="p-1.5 text-[#1A1A1A] hover:bg-[#E8E6E1] rounded-full transition-colors"
              aria-label="Refresh queue"
              title="Refresh"
            >
              <RefreshCw size={18} />
            </button>
          ) : undefined
        }
      />

      {loadState !== 'ready' ? (
        <div className="flex flex-col items-center justify-center p-10 text-center space-y-4">
          {loadState === 'loading' ? (
            <div className="w-8 h-8 rounded-full border-2 border-[#1A1A1A] border-t-transparent animate-spin" />
          ) : (
            <>
              <div className="w-14 h-14 rounded-full bg-[#E8E6E1] flex items-center justify-center text-[#1A1A1A]">
                <Lock size={24} />
              </div>
              {loadState === 'unauthorized' && (
                <>
                  <h2 className="text-xl font-black text-[#1A1A1A]">Sign in required</h2>
                  <Button variant="primary" size="md" onClick={() => router.push('/onboarding/email')}>
                    Sign In
                  </Button>
                </>
              )}
              {loadState === 'forbidden' && (
                <>
                  <h2 className="text-xl font-black text-[#1A1A1A]">Moderator access required</h2>
                  <p className="text-sm text-[#9A9894] max-w-xs">
                    This review queue is restricted to verified safety moderators.
                  </p>
                  <Button variant="primary" size="md" onClick={() => router.push('/home')}>
                    Back to Home
                  </Button>
                </>
              )}
              {loadState === 'error' && (
                <>
                  <h2 className="text-xl font-black text-[#1A1A1A]">Could not load queue</h2>
                  <p className="text-sm text-[#9A9894] max-w-xs">{errorMessage}</p>
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => {
                      setLoadState('loading')
                      void fetchQueue()
                    }}
                  >
                    Retry
                  </Button>
                </>
              )}
            </>
          )}
        </div>
      ) : (
        <div className="px-4 space-y-4">
          {/* Tabs */}
          <div className="flex gap-2 bg-[#E8E6E1] p-1 rounded-[14px]">
            <button
              type="button"
              onClick={() => setTab('reports')}
              className={`flex-1 py-2 text-xs font-bold rounded-[10px] transition-colors ${
                tab === 'reports' ? 'bg-white text-[#1A1A1A] shadow-sm' : 'text-[#5A5854]'
              }`}
            >
              Reports ({reports.filter((r) => r.status === 'open').length} open)
            </button>
            <button
              type="button"
              onClick={() => setTab('events')}
              className={`flex-1 py-2 text-xs font-bold rounded-[10px] transition-colors ${
                tab === 'events' ? 'bg-white text-[#1A1A1A] shadow-sm' : 'text-[#5A5854]'
              }`}
            >
              Blocked Messages ({events.length})
            </button>
          </div>

          {tab === 'reports' && (
            <>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {(['open', 'reviewing', 'resolved', 'dismissed', 'all'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize shrink-0 transition-colors ${
                      statusFilter === status
                        ? 'bg-[#1A1A1A] text-[#F5F4F0]'
                        : 'bg-white text-[#5A5854] border border-[#E8E6E1]'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>

              {visibleReports.length === 0 ? (
                <div className="bg-white rounded-[20px] p-8 text-center text-sm text-[#9A9894] shadow-card">
                  No {statusFilter === 'all' ? '' : statusFilter} reports right now.
                </div>
              ) : (
                <div className="space-y-3">
                  {visibleReports.map((report) => (
                    <div
                      key={report.id}
                      className="bg-white rounded-[20px] p-4 shadow-card border border-[#E8E6E1] space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <ShieldAlert size={16} className="text-[#C4714A] shrink-0" />
                          <span className="text-xs font-black uppercase tracking-wide text-[#1A1A1A]">
                            {report.reason.replace('_', ' ')}
                          </span>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize ${
                            STATUS_BADGE_CLASS[report.status]
                          }`}
                        >
                          {report.status}
                        </span>
                      </div>

                      <div className="bg-[#F5F4F0] rounded-[12px] p-3 text-sm text-[#1A1A1A]">
                        {report.message?.content ?? '(Message unavailable)'}
                      </div>

                      {report.details && (
                        <p className="text-xs text-[#5A5854]">
                          <span className="font-bold">Reporter note:</span> {report.details}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9A9894]">
                        <span>
                          Reported by @{report.reporter?.username ?? 'unknown'} · Sender @
                          {report.reported?.username ?? 'unknown'}
                        </span>
                        <span>{formatRelativeTime(report.created_at)}</span>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        {REPORT_STATUSES.map((nextStatus) => (
                          <button
                            key={nextStatus}
                            type="button"
                            disabled={updatingId === report.id || report.status === nextStatus}
                            onClick={() => handleStatusChange(report.id, nextStatus)}
                            className="px-3 py-1.5 rounded-[10px] text-xs font-bold capitalize border border-[#E8E6E1] bg-[#F5F4F0] text-[#1A1A1A] hover:bg-[#E8E6E1] disabled:opacity-40 transition-colors"
                          >
                            Mark {nextStatus}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'events' && (
            events.length === 0 ? (
              <div className="bg-white rounded-[20px] p-8 text-center text-sm text-[#9A9894] shadow-card">
                No blocked messages logged yet.
              </div>
            ) : (
              <div className="space-y-3">
                {events.map((ev) => (
                  <div
                    key={ev.id}
                    className="bg-white rounded-[20px] p-4 shadow-card border border-[#E8E6E1] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-[#C4714A] uppercase tracking-wide">
                        {ev.category.replace('_', ' ')} · {ev.rule}
                      </span>
                      <span className="text-[11px] text-[#9A9894]">
                        {formatRelativeTime(ev.created_at)}
                      </span>
                    </div>
                    <div className="bg-[#F5F4F0] rounded-[12px] p-3 text-sm text-[#1A1A1A]">
                      {ev.content_snapshot}
                    </div>
                    <p className="text-[11px] text-[#9A9894]">
                      Sender @{ev.profile?.username ?? ev.user_id.slice(0, 8)} · Campaign{' '}
                      {ev.campaign_id.slice(0, 8)}
                    </p>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      )}
    </div>
  )
}
