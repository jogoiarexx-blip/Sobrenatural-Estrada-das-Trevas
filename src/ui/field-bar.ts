const icons = {
  'season-open': 'M4 4h16v16H4z M4 9h16 M9 9v11 M13 13h4m-4 3h3',
  'journal-open': 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  'inventory-open': 'M9 6V3h6v3 M5 21V10a7 5 0 0 1 14 0v11z M8 21v-7h8v7 M9 10h6',
  'gps-open': 'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3z M9 3v15 M15 6v15',
  'network-open': 'M9 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0 M5 20v-2a7 5 0 0 1 14 0v2 M4 6q-4 4 0 8 M20 6q4 4 0 8',
  'services-open': 'M4 9h16v12H4z M3 9l2-6h14l2 6 M9 9v3m6-3v3 M9 21v-6h6v6',
  'property-open': 'M2 11L12 2l10 9M5 10v11h14V10M10 21v-7h4v7',
  'progression-open': 'M4 20v-5m6 5v-8m6 8V9M3 10l6-6 4 3 7-5m-5 0h5v5',
  'combat-action': 'M3 12h5m8 0h5M12 3v5m0 8v5M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0',
}

export function fieldBar() {
  const bar = document.createElement('nav')
  bar.id = 'field-bar'
  bar.setAttribute('aria-label','Atalhos da campanha')
  for (const [id,path] of Object.entries(icons)) {
    const button = document.getElementById(id)!
    const key = button.getAttribute('aria-keyshortcuts') ?? (id === 'journal-open' ? 'J' : '')
    const icon = document.createElementNS('http://www.w3.org/2000/svg','svg')
    icon.setAttribute('viewBox','0 0 24 24')
    icon.setAttribute('aria-hidden','true')
    const line = document.createElementNS(icon.namespaceURI,'path')
    line.setAttribute('d',path)
    icon.append(line)
    const update = () => {
      button.dataset.hint = button.textContent + (key && !button.textContent?.includes('(' + key + ')') ? ' · ' + key : '')
    }
    update()
    // Dynamic labels (season and training) replace the button text during play.
    const host = document.createElement('span')
    if (key) host.dataset.key = key
    host.append(button, icon)
    bar.append(host)
    new MutationObserver(update).observe(button,{childList:true})
  }
  document.querySelector('.controls')!.append(bar)
  document.querySelector('#pause-help')!.textContent = document.querySelector('#play-controls')!.textContent
}
