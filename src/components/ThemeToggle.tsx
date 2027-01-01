import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { clsx } from 'clsx'

type Theme = 'light' | 'dark' | 'system'

export function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>('system')
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('light')

  useEffect(() => {
    const saved = localStorage.getItem('br-theme') as Theme | null
    if (saved) {
      setTheme(saved)
      applyTheme(saved)
    } else {
      const system = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
      setResolvedTheme(system)
    }
  }, [])

  const applyTheme = (t: Theme) => {
    if (t === 'system') {
      const system = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
      setResolvedTheme(system)
    } else {
      setResolvedTheme(t)
    }
    document.documentElement.classList.remove('light', 'dark')
    document.documentElement.classList.add(t === 'system' ? resolvedTheme : t)
  }

  const toggleTheme = () => {
    const themes: Theme[] = ['light', 'dark', 'system']
    const currentIndex = themes.indexOf(theme)
    const nextTheme = themes[(currentIndex + 1) % themes.length]
    setTheme(nextTheme)
    localStorage.setItem('br-theme', nextTheme)
    applyTheme(nextTheme)
  }

  return (
    <button
      onClick={toggleTheme}
      className={clsx(
        'rounded-lg p-2 text-slate-600 hover:text-[#0f1f3d] hover:bg-slate-100 transition-colors',
        className
      )}
      title="Toggle theme"
      aria-label="Toggle theme"
    >
      {theme === 'dark' ? (
        <Sun className="h-5 w-5" />
      ) : theme === 'light' ? (
        <Moon className="h-5 w-5" />
      ) : (
        resolvedTheme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />
      )}
    </button>
  )
}