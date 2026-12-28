/* One source of install commands for the showcase, catalog and docs. */
window.OpenInstall = (() => {
  const pkg = '@datasatyam/openui-kit'
  const runners = {
    npm: 'npx ' + pkg,
    pnpm: 'pnpm --package=' + pkg + ' dlx openui-kit',
    yarn: 'yarn dlx -p ' + pkg + ' openui-kit',
    bun: 'bunx --package ' + pkg + ' openui-kit',
  }
  const timers = new WeakMap()
  function command(pm, slug, format) {
    if (!Object.hasOwn(runners, pm) || !/^[a-z0-9][a-z0-9-]*$/.test(slug) ||
        !['offline','online','vue'].includes(format)) throw new Error('Invalid install selection')
    return runners[pm] + ' add ' + slug + ' --format ' + format
  }
  async function write(text) {
    if (!text?.trim()) return false
    try { await navigator.clipboard.writeText(text); return true } catch {}
    const field = document.createElement('textarea')
    const focused = document.activeElement
    try {
      field.value = text
      field.className = 'sr-copy'
      document.body.append(field)
      field.focus({preventScroll:true})
      field.select()
      return document.execCommand('copy') === true
    } catch { return false }
    finally { field.remove(); focused?.focus({preventScroll:true}) }
  }
  async function copy(text, btn, label) {
    clearTimeout(timers.get(btn))
    const ok = await write(text)
    btn.setAttribute('aria-live','polite')
    btn.textContent = ok ? 'Copied' : 'Copy failed'
    btn.classList.toggle('copied',ok)
    clearTimeout(timers.get(btn))
    timers.set(btn,setTimeout(() => {
      btn.textContent = label
      btn.classList.remove('copied')
    },1600))
  }
  document.querySelectorAll('[data-package-copy]').forEach(btn => {
    btn.onclick = () => copy(btn.previousElementSibling.textContent,btn,'Copy')
  })
  return {command, copy, write, runners}
})()

