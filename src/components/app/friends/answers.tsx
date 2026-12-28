import { type Answer, findQuestion, LEARN } from '@/lib/friends/questions'

/** Her "Get to know me" answers as small cards. */
export function Answers({ answers, learning }: { answers: Answer[]; learning: string[] }) {
  return (
    <dl className="space-y-2.5">
      {answers.map(({ q, a }) => {
        const question = findQuestion(q)
        return question && (
          <div key={q} className="rounded-2xl bg-lync-light px-4 py-3.5">
            <dt className="text-sm font-semibold text-lync-dark">{question.text}</dt>
            <dd className="mt-1 text-lg leading-snug font-semibold break-words">
              {a}
              {q === LEARN && learning.length > 0 && <span className="mt-1 block text-sm font-medium text-dark/75">{learning.join(' · ')}</span>}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}
