/**
 * Backend hook for the "Book a visit" form.
 *
 * To connect a real backend set VITE_LEADS_ENDPOINT (e.g. in .env) to a URL that accepts a JSON POST,
 * or replace the body of `submitLead`. Until then the lead is only logged in the console
 * and nothing leaves the browser.
 */
export interface Lead {
  name: string
  phone: string
  email: string
  unit: string
  date: string
  message: string
  consent: boolean
  lang: 'en' | 'ar'
  source: string
  /** honeypot: real users leave this empty */
  website?: string
}

export async function submitLead(lead: Lead): Promise<{ delivered: boolean }> {
  if (lead.website) return { delivered: false } // bot
  const url = import.meta.env.VITE_LEADS_ENDPOINT as string | undefined
  if (!url) {
    await new Promise((r) => setTimeout(r, 700))
    console.info('[leads] No backend configured (set VITE_LEADS_ENDPOINT). Lead not sent:', { ...lead, phone: '…', email: '…' })
    return { delivered: false }
  }
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(lead) })
  if (!res.ok) throw new Error(`Lead endpoint responded ${res.status}`)
  return { delivered: true }
}
