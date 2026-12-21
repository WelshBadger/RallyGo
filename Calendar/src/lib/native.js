import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { Share } from '@capacitor/share'
import { Clipboard } from '@capacitor/clipboard'
import { StatusBar, Style } from '@capacitor/status-bar'

// The App Store / Google Play build runs this same web app inside a native
// shell (Capacitor). These helpers smooth over the few places where a phone
// app behaves differently from the website.

export const isNative = Capacitor.isNativePlatform()

// Links we hand to other people (share page, calendar feed) must point at the
// public website, not at the app's private capacitor://localhost origin.
export const PUBLIC_URL = 'https://myrallycalendar.co.uk'
// Older addresses that still serve the same site, so links already shared keep opening in the app
const APP_HOSTS = ['myrallycalendar.co.uk', 'www.myrallycalendar.co.uk', 'rallycalendar.app', 'calendar.rallygo.co.uk']
export const publicOrigin = () => (isNative ? PUBLIC_URL : window.location.origin)

export async function openExternal(url) {
  if (!isNative) { window.open(url, '_blank', 'noopener'); return }
  if (/^https?:/i.test(url)) await Browser.open({ url, presentationStyle: 'popover' })
  else window.location.href = url // webcal:, mailto:, tel: go to the phone's own apps
}

export async function shareUrl(title, url) {
  if (isNative) { try { await Share.share({ title, url }) } catch {} return true }
  if (navigator.share) { try { await navigator.share({ title, url }) } catch {} return true }
  return false
}

export async function copyText(text) {
  if (isNative) return Clipboard.write({ string: text })
  return navigator.clipboard.writeText(text)
}

// Native start-up: links out to Rally Logistics, RallyGo, Google Calendar etc.
// open in an in-app browser sheet so the competitor never loses their calendar,
// and Android's back button walks back through the app's pages.
export function initNative(navigate) {
  if (!isNative) return
  StatusBar.setStyle({ style: Style.Light }).catch(() => {})

  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]')
    if (!a) return
    const href = a.getAttribute('href')
    if (!/^(https?|webcal|mailto|tel):/i.test(href)) return
    e.preventDefault()
    openExternal(href)
  }, true)

  App.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) window.history.back()
    else App.exitApp()
  })

  // https://myrallycalendar.co.uk/... links opened on the phone (universal / app links)
  App.addListener('appUrlOpen', ({ url }) => {
    try {
      const u = new URL(url)
      if (APP_HOSTS.includes(u.host)) navigate(u.pathname + u.search)
    } catch {}
  })
}
