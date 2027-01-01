import { jsPDF } from 'jspdf'
import type { Project, ExportFormat } from '../types'

const download = (filename: string, content: string | Blob, type: string) => {
  const blob = content instanceof Blob ? content : new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

const formatDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' })

const escapeMarkdown = (text: string) => text.replace(/([*[\]\\])/g, '\\$1')

export const exportToMarkdown = (project: Project): string => {
  const lines = [
    `# ${project.name}`,
    '',
    `**Generated:** ${formatDate(project.updated)}`,
    '',
    '---',
    '',
    '## Project Brief',
    '',
    ...project.items.map(i => {
      const value = i.status === 'Confirmed' ? (i.quote || '') : 'To be confirmed'
      return `${escapeMarkdown(i.label)}: ${escapeMarkdown(value)}${project.items.length > 0 ? (i.status !== 'Confirmed' ? ` [P${i.priority}]` : '') : ''}`
    }),
    '',
  ]

  if (project.asked.length > 0) {
    lines.push('## Questions for Client')
    project.asked.forEach((q, i) => {
      lines.push(`${i + 1}. ${escapeMarkdown(q)}`)
    })
    lines.push('')
  }

  const inScopeItems = project.scope.inScope.filter(Boolean)
  if (inScopeItems.length > 0) {
    lines.push('## Scope Control')
    lines.push('### In Scope')
    inScopeItems.forEach(item => lines.push(`- ${escapeMarkdown(item)}`))
    lines.push('')
  }

  const outOfScopeItems = project.scope.outOfScope.filter(Boolean)
  if (outOfScopeItems.length > 0) {
    lines.push('### Out of Scope')
    outOfScopeItems.forEach(item => lines.push(`- ${escapeMarkdown(item)}`))
    lines.push('')
  }

  const assumptions = project.scope.assumptions.filter(Boolean)
  if (assumptions.length > 0) {
    lines.push('### Assumptions')
    assumptions.forEach(item => lines.push(`- ${escapeMarkdown(item)}`))
    lines.push('')
  }

  const handoverItems = [...project.handover.acceptance, ...project.handover.clientProvides].filter(Boolean)
  if (handoverItems.length > 0) {
    lines.push('## Handover & Acceptance')
    lines.push('### Acceptance Criteria')
    project.handover.acceptance.filter(Boolean).forEach(item => lines.push(`- ${escapeMarkdown(item)}`))
    lines.push('')
    lines.push('### Client Must Provide')
    project.handover.clientProvides.filter(Boolean).forEach(item => lines.push(`- ${escapeMarkdown(item)}`))
    lines.push('')
  }

  const whoPaysItems = Object.keys(project.matrix)
  if (whoPaysItems.length > 0) {
    lines.push('## Who Pays What')
    whoPaysItems.forEach(item => {
      lines.push(`- **${escapeMarkdown(item)}:** ${escapeMarkdown(project.matrix[item])}`)
    })
    lines.push('')
  }

  return lines.join('\n')
}

export const exportToPDF = (project: Project) => {
  const doc = new jsPDF('p', 'mm', 'a4')
  const lineHeight = 8
  let y = 15

  const addText = (txt: string, opts: { bold?: boolean; size?: number } = {}) => {
    doc.setFontSize(opts.size || 12)
    doc.setFont('Helvetica', opts.bold ? 'bold' : 'normal')
    const lines = doc.splitTextToSize(txt, 180)
    lines.forEach((line: string) => {
      if (y > 280) { doc.addPage(); y = 15 }
      doc.text(line, 15, y)
      y += lineHeight
    })
  }

  addText(project.name || 'Project Brief', { bold: true, size: 20 })
  y += 5
  addText(`Generated: ${formatDate(project.updated)}`, { size: 10 })
  y += 10

  addText('----------------------------------------')
  y += 5

  addText('PROJECT BRIEF', { bold: true, size: 14 })
  project.items.forEach(i => {
    const value = i.status === 'Confirmed' ? (i.quote || '') : 'To be confirmed'
    const prefix = i.status === 'Confirmed' ? '✓' : i.status === 'Unclear' ? '!' : '?'
    addText(`${prefix} ${i.label}: ${value}${i.status !== 'Confirmed' ? ` [P${i.priority}]` : ''}`)
  })

  if (project.asked.length > 0) {
    y += 5
    addText('QUESTIONS FOR CLIENT', { bold: true, size: 14 })
    project.asked.forEach((q, i) => addText(`${i + 1}. ${q}`))
  }

  const inScopeItems = project.scope.inScope.filter(Boolean)
  const outOfScopeItems = project.scope.outOfScope.filter(Boolean)
  const assumptions = project.scope.assumptions.filter(Boolean)

  if (inScopeItems.length || outOfScopeItems.length || assumptions.length) {
    y += 5
    addText('SCOPE CONTROL', { bold: true, size: 14 })
    if (inScopeItems.length) {
      addText('In Scope:', { bold: true })
      inScopeItems.forEach(item => addText(`  • ${item}`))
    }
    if (outOfScopeItems.length) {
      addText('Out of Scope:', { bold: true })
      outOfScopeItems.forEach(item => addText(`  • ${item}`))
    }
    if (assumptions.length) {
      addText('Assumptions:', { bold: true })
      assumptions.forEach(item => addText(`  • ${item}`))
    }
  }

  if (project.handover.acceptance.length || project.handover.clientProvides.length) {
    y += 5
    addText('HANDOVER & ACCEPTANCE', { bold: true, size: 14 })
    if (project.handover.acceptance.length) {
      addText('Acceptance Criteria:', { bold: true })
      project.handover.acceptance.filter(Boolean).forEach(item => addText(`  • ${item}`))
    }
    if (project.handover.clientProvides.length) {
      addText('Client Must Provide:', { bold: true })
      project.handover.clientProvides.filter(Boolean).forEach(item => addText(`  • ${item}`))
    }
  }

  const whoPaysItems = Object.keys(project.matrix)
  if (whoPaysItems.length) {
    y += 5
    addText('WHO PAYS WHAT', { bold: true, size: 14 })
    whoPaysItems.forEach(item => addText(`  • ${item}: ${project.matrix[item]}`))
  }

  doc.save(`${project.name || 'briefready'}.pdf`)
}

export const exportToDOCX = (project: Project) => {
  // Generate HTML-based Word document blob (.doc format compatible with Word)
  const markdown = exportToMarkdown(project)
  const htmlContent = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta charset="utf-8"><title>${project.name}</title></head>
    <body style="font-family: Calibri, sans-serif; line-height: 1.6; color: #17233c; padding: 20px;">
      <h1>${project.name}</h1>
      <p><em>Generated: ${formatDate(project.updated)}</em></p>
      <hr/>
      <h2>Project Brief</h2>
      <ul>
        ${project.items.map(i => `<li><strong>${i.label}:</strong> ${i.status === 'Confirmed' ? (i.quote || '') : 'To be confirmed'} ${i.status !== 'Confirmed' ? `[P${i.priority}]` : ''}</li>`).join('')}
      </ul>
      ${project.asked.length > 0 ? `
        <h2>Questions for Client</h2>
        <ol>
          ${project.asked.map(q => `<li>${q}</li>`).join('')}
        </ol>
      ` : ''}
      ${project.scope.inScope.length > 0 ? `
        <h2>Scope Control</h2>
        <h3>In Scope</h3>
        <ul>${project.scope.inScope.filter(Boolean).map(i => `<li>${i}</li>`).join('')}</ul>
      ` : ''}
      ${project.scope.outOfScope.length > 0 ? `
        <h3>Out of Scope</h3>
        <ul>${project.scope.outOfScope.filter(Boolean).map(i => `<li>${i}</li>`).join('')}</ul>
      ` : ''}
      ${project.scope.assumptions.length > 0 ? `
        <h3>Assumptions</h3>
        <ul>${project.scope.assumptions.filter(Boolean).map(i => `<li>${i}</li>`).join('')}</ul>
      ` : ''}
    </body>
    </html>
  `
  download(`${project.name || 'brief'}.doc`, htmlContent, 'application/msword')
}

export const downloadProject = (project: Project, format: ExportFormat) => {
  if (format === 'markdown') {
    download(`${project.name || 'brief'}.md`, exportToMarkdown(project), 'text/markdown')
  } else if (format === 'pdf') {
    exportToPDF(project)
  } else if (format === 'docx') {
    exportToDOCX(project)
  }
}