import { useEffect, useState } from 'react'
import { Calendar, Download, FileText, LogOut, Package, Settings, User } from 'lucide-react'
import type { Activity, Project } from '../types'
import { clsx } from 'clsx'

type Props = {
  projects: Project[]
  activities: Activity[]
  onClearActivities: () => void
}

export function RecentActivity({ projects, activities, onClearActivities }: Props) {
  const [showAll, setShowAll] = useState(false)

  const getActivityIcon = (type: Activity['type']) => {
    switch (type) {
      case 'project_created': return <Package className="h-4 w-4" />
      case 'project_updated': return <FileText className="h-4 w-4" />
      case 'project_downloaded': return <Download className="h-4 w-4" />
      case 'login': return <User className="h-4 w-4" />
      case 'logout': return <LogOut className="h-4 w-4" />
      case 'settings_changed': return <Settings className="h-4 w-4" />
    }
  }

  const getActivityLabel = (activity: Activity) => {
    switch (activity.type) {
      case 'project_created': return 'Created project'
      case 'project_updated': return 'Updated project'
      case 'project_downloaded': return 'Downloaded'
      case 'login': return 'Logged in'
      case 'logout': return 'Logged out'
      case 'settings_changed': return 'Changed settings'
    }
  }

  const formatTime = (iso: string) => {
    const date = new Date(iso)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    return `${diffDays}d ago`
  }

  const displayActivities = showAll ? activities : activities.slice(0, 5)

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-[#0f1f3d] flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Recent Activity
        </h3>
        {activities.length > 0 && (
          <button
            onClick={() => setShowAll(!showAll)}
            className="text-sm text-slate-500 hover:text-[#0f1f3d] transition"
          >
            {showAll ? 'Show less' : 'Show all'}
          </button>
        )}
      </div>

      {activities.length === 0 ? (
        <p className="text-slate-400 text-sm py-4 text-center">No recent activity</p>
      ) : (
        <ul className="space-y-3">
          {displayActivities.map(activity => (
            <li key={activity.id} className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition">
              <span className="w-8 h-8 rounded-lg bg-[#e8743b]/10 flex items-center justify-center text-[#e8743b]">
                {getActivityIcon(activity.type)}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-[#0f1f3d]">
                  {activity.details?.projectName
                    ? `${getActivityLabel(activity)}: ${activity.details.projectName}`
                    : getActivityLabel(activity)}
                </p>
                <p className="text-xs text-slate-400">{formatTime(activity.timestamp)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {activities.length > 5 && (
        <button
          onClick={() => setShowAll(!showAll)}
          className="mt-3 w-full text-sm text-slate-500 hover:text-[#0f1f3d] transition"
        >
          {showAll ? 'Show less' : `View all ${activities.length} activities`}
        </button>
      )}
    </div>
  )
}

export function QuickActions({
  projects,
  onNewAudit,
  onOpenProject,
  onBrowseTemplates,
  onSettings
}: {
  projects: Project[]
  onNewAudit: () => void
  onOpenProject: (p: Project) => void
  onBrowseTemplates: () => void
  onSettings: () => void
}) {
  const recentProjects = [...projects].sort((a, b) => new Date(b.updated).getTime() - new Date(a.updated).getTime()).slice(0, 3)

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-6">
      <h3 className="font-semibold text-[#0f1f3d] dark:text-white mb-4">Quick Actions</h3>

      <div className="space-y-3">
        <button
          onClick={onNewAudit}
          className="block w-full text-left p-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#e8743b]/40 hover:shadow-sm transition hover:bg-slate-50 dark:hover:bg-slate-700/50"
        >
          <div className="font-medium text-[#0f1f3d] dark:text-white">New Scope Audit</div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Start a new project audit</p>
        </button>

        {recentProjects.length > 0 && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-700">
            <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-2">Recent</p>
            <ul className="space-y-2">
              {recentProjects.map(p => (
                <button
                  key={p.id}
                  onClick={() => onOpenProject(p)}
                  className="block text-left p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/50 transition"
                >
                  <div className="font-medium text-sm text-[#0f1f3d] dark:text-white truncate">{p.name}</div>
                  <div className="text-xs text-slate-400 dark:text-slate-500">{p.score}% clarity • {new Date(p.updated).toLocaleDateString()}</div>
                </button>
              ))}
            </ul>
          </div>
        )}

        <button
          onClick={onBrowseTemplates}
          className="block w-full text-left p-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#e8743b]/40 hover:shadow-sm transition hover:bg-slate-50 dark:hover:bg-slate-700/50"
        >
          <div className="font-medium text-[#0f1f3d] dark:text-white">Browse Templates</div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Start from proven templates</p>
        </button>

        <button
          onClick={onSettings}
          className="block w-full text-left p-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#e8743b]/40 hover:shadow-sm transition hover:bg-slate-50 dark:hover:bg-slate-700/50"
        >
          <div className="font-medium text-[#0f1f3d] dark:text-white">Settings</div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Manage preferences and account</p>
        </button>
      </div>
    </div>
  )
}