import { useState, useMemo } from 'react'
import { Lightbulb, AlertCircle, CheckCircle, Clock, Target, Users, BarChart3 } from 'lucide-react'
import type { Item } from '../analyse'
import { detectRisks, commercialStats, COMMERCIAL_POINTS } from '../lib/utils'
import { clsx } from 'clsx'

type Props = {
  items: Item[]
  text: string
  onApplySuggestion: (type: string, data?: unknown) => void
}

type Suggestion = {
  id: string
  title: string
  description: string
  icon: React.ReactNode
  severity: 'info' | 'warning' | 'critical'
  apply: () => { type: string; data?: unknown }
}

export function IntelligentSuggestions({ items, text, onApplySuggestion }: Props) {
  const [showAll, setShowAll] = useState(false)

  const score = useMemo(() => {
    if (!items.length) return 0
    return Math.round(
      items.reduce((sum, item) => sum + item.weight * (item.status === 'Confirmed' ? 1 : item.status === 'Unclear' ? 0.5 : 0), 0) /
      items.reduce((sum, item) => sum + item.weight, 0) * 100
    )
  }, [items])

  const suggestions = useMemo<Suggestion[]>(() => {
    const s: Suggestion[] = []

    if (score > 0 && score < 50) {
      s.push({
        id: 'clarity-low',
        title: 'Improve Clarity',
        description: `Your brief is ${score}% clear. Add more confirmed details to improve clarity.`,
        icon: <Target className="h-4 w-4" />,
        severity: 'warning',
        apply: () => ({ type: 'focus_clarification', data: { currentScore: score } })
      })
    } else if (score >= 80) {
      s.push({
        id: 'clarity-high',
        title: 'Excellent Clarity!',
        description: `Your brief is ${score}% clear. Ready to save or share.`,
        icon: <CheckCircle className="h-4 w-4" />,
        severity: 'info',
        apply: () => ({ type: 'ready_to_share', data: { score } })
      })
    }

    const missingCritical = items.filter(i => i.status === 'Missing' && i.priority === 1)
    if (missingCritical.length > 0) {
      s.push({
        id: 'missing-critical',
        title: 'Missing Critical Details',
        description: `Missing: ${missingCritical.map(i => i.label).join(', ')}. These are essential for scoping.`,
        icon: <AlertCircle className="h-4 w-4" />,
        severity: 'critical',
        apply: () => ({ type: 'fill_missing', data: { items: missingCritical } })
      })
    }

    const budgetStatus = items.find(i => i.label === 'Budget')
    if (budgetStatus?.status === 'Missing') {
      s.push({
        id: 'budget-missing',
        title: 'Budget Not Mentioned',
        description: 'Add budget information to enable accurate cost estimation.',
        icon: <BarChart3 className="h-4 w-4" />,
        severity: 'critical',
        apply: () => ({ type: 'add_budget' })
      })
    }

    const launchStatus = items.find(i => i.label === 'Launch date')
    if (launchStatus?.status === 'Missing') {
      s.push({
        id: 'timeline-missing',
        title: 'Timeline Not Set',
        description: 'Specify the delivery deadline to enable timeline planning.',
        icon: <Clock className="h-4 w-4" />,
        severity: 'warning',
        apply: () => ({ type: 'add_timeline' })
      })
    }

    const contentStatus = items.find(i => i.label === 'Content owner')
    if (contentStatus?.status === 'Unclear') {
      s.push({
        id: 'content-clarify',
        title: 'Clarify Content Ownership',
        description: 'Determine who provides content (text, images, branding).',
        icon: <Users className="h-4 w-4" />,
        severity: 'warning',
        apply: () => ({ type: 'clarify_content' })
      })
    }

    const risks = detectRisks(text)
    if (risks.length > 0) {
      s.push({
        id: 'risks-detected',
        title: 'Potential Scope Risks',
        description: risks.join('. ') + '.',
        icon: <AlertCircle className="h-4 w-4" />,
        severity: 'critical',
        apply: () => ({ type: 'review_risks', data: { risks } })
      })
    }

    const commStats = commercialStats(items)
    if (commStats.pct < 50 && items.length > 0) {
      s.push({
        id: 'commercial-incomplete',
        title: 'Commercial Terms Incomplete',
        description: `Only ${commStats.confirmed} of ${COMMERCIAL_POINTS.length} commercial terms confirmed.`,
        icon: <BarChart3 className="h-4 w-4" />,
        severity: 'warning',
        apply: () => ({ type: 'complete_commercial', data: { count: commStats.confirmed, total: COMMERCIAL_POINTS.length } })
      })
    }

    return s
  }, [items, text, score])

  const displaySuggestions = showAll ? suggestions : suggestions.slice(0, 3)

  const handleApply = (suggestion: Suggestion) => {
    const result = suggestion.apply()
    onApplySuggestion(result.type, result.data)
  }

  const severityColors = {
    info: 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300',
    warning: 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300',
    critical: 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300',
  }

  if (suggestions.length === 0) return null

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-[#0f1f3d] dark:text-white flex items-center gap-2">
          <Lightbulb className="h-5 w-5 text-amber-500" />
          Intelligent Suggestions
        </h3>
        {suggestions.length > 3 && (
          <button
            onClick={() => setShowAll(!showAll)}
            className="text-sm text-slate-500 dark:text-slate-400 hover:text-[#0f1f3d] dark:hover:text-white transition"
          >
            {showAll ? 'Show less' : `+${suggestions.length - 3} more`}
          </button>
        )}
      </div>

      <div className="space-y-3">
        {displaySuggestions.map(suggestion => (
          <div
            key={suggestion.id}
            className={clsx(
              'p-4 rounded-lg border transition-all cursor-pointer hover:shadow-xs',
              severityColors[suggestion.severity]
            )}
            onClick={() => handleApply(suggestion)}
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5">{suggestion.icon}</span>
              <div className="flex-1">
                <h4 className="font-medium text-sm">{suggestion.title}</h4>
                <p className="text-xs mt-1 opacity-90">{suggestion.description}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}