import { RALLYGO_URL } from './config'

// The calendar stands on its own, so its back buttons stay inside it. The one
// exception is someone who tapped through from RallyGo: they get a way back there.
// The browser keeps the referrer through reloads and in-app navigation, and drops
// it when the calendar is opened directly, so nothing needs storing.
const RALLYGO_HOSTS = ['rallygo.co.uk', 'www.rallygo.co.uk']

function referrerHost() {
  try { return new URL(document.referrer).hostname } catch { return '' }
}

export const cameFromRallyGo = RALLYGO_HOSTS.includes(referrerHost())
export const RALLYGO_CHOICES = `${RALLYGO_URL}/competitor`
