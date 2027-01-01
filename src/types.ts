export type Status = 'Confirmed' | 'Unclear' | 'Missing'

export type Item = {
  label: string
  status: Status
  quote?: string
  question: string
  priority: 1 | 2 | 3
  weight: number
}

export type ScopeBlock = { inScope: string[]; outOfScope: string[]; assumptions: string[] }
export type Handover = { acceptance: string[]; clientProvides: string[] }
export type BriefParts = { scope: ScopeBlock; handover: Handover }
export type Version = { id: string; at: string; brief: string; name: string }
export type DiffLine = { mark: 'same' | 'add' | 'del'; text: string }

export type Settings = {
  defaultName: string
  exportPriorities: boolean
  includeQuestions: boolean
  theme: 'light' | 'dark' | 'system'
  accentColor: string
}

export type Project = {
  id: string
  name: string
  text: string
  items: Item[]
  asked: string[]
  brief: string
  checklist: Record<string, boolean>
  matrix: Record<string, string>
  scope: ScopeBlock
  handover: Handover
  versions: Version[]
  score: number
  draft: boolean
  updated: string
}

export type AuthUser = {
  id: string
  email: string
  name: string
}

export type DemoUser = {
  id: string
  email: string
  name: string
}

export type Activity = {
  id: string
  type: 'project_created' | 'project_updated' | 'project_downloaded' | 'login' | 'logout' | 'settings_changed'
  timestamp: string
  details?: Record<string, unknown>
}

export type ExportFormat = 'pdf' | 'docx' | 'markdown'