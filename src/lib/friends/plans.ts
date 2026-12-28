/**
 * How matches arrive, and how many. Every amount is here and nowhere else.
 *
 * She gets `atOnce` matches straight away, and a new one each time she answers
 * one, until she has had her plan's number of new girls in the last `days` days.
 * A hi to a new girl in Browse counts as well. Answering someone who said hi
 * first, and everything in chats already open, never counts.
 */
export const PLANS = ['free', 'plus'] as const
export type Plan = (typeof PLANS)[number]

export const MATCHES = {
  atOnce: 2,
  days: 7,
  /** New girls per `days` days. null: no limit. */
  newGirls: { free: 3, plus: null } satisfies Record<Plan, number | null>,
}

/** The button to ask for more. Off until the owner has chosen the price and how it is paid. */
export const upgradeOn = () => process.env.FRIENDS_UPGRADE === 'on'
