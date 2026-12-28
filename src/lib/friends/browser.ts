/**
 * Where she opened the app, as far as it matters for staying signed in:
 * - "in-app": the browser inside Instagram, WhatsApp, TikTok and so on. It has its own memory and may forget her.
 * - "iphone": a normal iPhone browser. The app on her home screen has a memory of its own there.
 * WhatsApp and others sometimes show a page in a sheet that looks exactly like Safari. Those count as "iphone".
 */
export function whereIsShe(userAgent: string, installed: boolean): { kind: 'in-app' | 'iphone' | null; phone: 'iphone' | 'android' | null } {
  const phone = /iPhone|iPod|iPad/.test(userAgent) ? 'iphone' : /Android/.test(userAgent) ? 'android' : null
  if (installed || !phone) return { kind: null, phone }
  const named = /Instagram|WhatsApp|FBAN|FBAV|FB_IAB|musical_ly|BytedanceWebview|TikTok|Snapchat|Pinterest|LinkedInApp|\bLine\/|\bGSA\//i.test(userAgent)
  // Without a name: Android says "wv", and on iPhone only real browsers end with "Safari/".
  const nameless = phone === 'android' ? /; wv\)/.test(userAgent) : !/Safari\//.test(userAgent)
  if (named || nameless) return { kind: 'in-app', phone }
  return { kind: phone === 'iphone' ? 'iphone' : null, phone }
}
