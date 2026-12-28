/** Opens the WhatsApp sheet (email first, then the invite) from any site page. */
export const OPEN_JOIN_EVENT = 'lync:open-whatsapp-join'
export const openJoinSheet = () => window.dispatchEvent(new Event(OPEN_JOIN_EVENT))
