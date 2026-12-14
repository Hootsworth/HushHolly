import Image from 'next/image'
import { ArrowIcon } from './Icons'

const steps = [
  ['invite', 'Create a room', 'Set a budget and date, then share a private link or invite code.'],
  [
    'wishlist',
    'Share wishlists',
    'Jot down a few gift ideas, your favorites, and anything to avoid.',
  ],
  [
    'present',
    'Draw names',
    'The host starts the draw. Open your secret match and find their wishlist.',
  ],
]

const questions = [
  [
    'How do I join an exchange?',
    'Open your host’s invitation link, or choose “Join a room” and enter the 10-character code after signing in. Confirm your name before the host draws names.',
  ],
  [
    'Who can see my match?',
    'Only you can open your match. The host can start the draw, but can’t see everyone’s pairings.',
  ],
  [
    'How many people do we need?',
    'Two people can exchange gifts, but they’ll know who drew them. For a surprise, invite at least three people, including the host. Everyone gives and receives one gift.',
  ],
  [
    'Can I change my wishlist?',
    'Yes. Sign in on any device, open your room, edit your list and save it. Your Santa can see the changes the next time they open the room.',
  ],
]

export default function Guide() {
  return (
    <>
      <section id="how-it-works" className="page-width scroll-mt-7 pb-16 text-center md:pb-24">
        <div className="flex items-center justify-center gap-3 sm:gap-5">
          <span className="h-px grow bg-cherry/40" />
          {[false, true].map((flip) => (
            <svg
              key={String(flip)}
              aria-hidden="true"
              viewBox="0 0 32 30"
              className={`w-6 text-cherry sm:w-8 ${flip ? 'order-2 rotate-180' : ''}`}
              fill="currentColor"
            >
              <path d="M27 11 12 2q-4-3-5 0t20 9ZM25 16 5 13q-6 0-4 3t24 0ZM27 20 9 26q-5 2-1 4t19-10Z" />
            </svg>
          ))}
          <h2 className="font-display text-[clamp(1.9rem,3.45vw,3rem)] leading-none font-medium tracking-[-.05em]">
            How it works
          </h2>
          <span className="order-3 h-px grow bg-cherry/40" />
        </div>
        <ol className="mt-10 grid gap-10 md:mt-14 md:grid-cols-3 md:gap-4">
          {steps.map(([art, title, description], index) => (
            <li key={art} className="group relative">
              <Image
                src={`/${art}.webp`}
                alt=""
                width={116}
                height={116}
                className="mx-auto w-24 transition-transform duration-300 group-hover:-translate-y-1 group-hover:-rotate-6 md:w-28"
              />
              {index < 2 && (
                <svg
                  className={`absolute top-10 left-[79%] hidden w-[46%] text-cherry md:block ${index ? 'scale-y-[-1]' : ''}`}
                  viewBox="0 0 175 38"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                >
                  <path d="M3 29Q86 -12 168 25" strokeDasharray="5 7" />
                  <path d="m158 28 13-2-8-10" />
                </svg>
              )}
              <h3 className="mt-4 font-display text-[25px] font-medium tracking-[-.035em] sm:text-[28px]">
                <span className="mr-1 text-cherry italic">{index + 1}.</span> {title}
              </h3>
              <p className="mx-auto mt-2 max-w-[295px] text-base leading-relaxed text-muted">
                {description}
              </p>
            </li>
          ))}
        </ol>
      </section>
      <section id="faq" className="border-y border-rule bg-cherry/[.03] py-14 md:py-20">
        <div className="page-width grid gap-8 md:grid-cols-[2fr_3fr]">
          <h2 className="font-display text-4xl font-medium tracking-[-.04em] sm:text-5xl">
            Frequently asked
            <br />
            <em className="text-cherry">questions</em>
          </h2>
          <div className="divide-y divide-rule border-y border-rule">
            {questions.map(([question, answer]) => (
              <details key={question} className="group">
                <summary className="flex cursor-pointer items-center justify-between gap-4 py-5 text-lg font-medium transition-colors hover:text-cherry">
                  {question}
                  <svg
                    className="size-5 shrink-0 text-cherry transition-transform duration-300 group-open:rotate-45"
                    viewBox="0 0 20 20"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <path d="M10 1v18M1 10h18" />
                  </svg>
                </summary>
                <p className="arrive max-w-xl pb-6 pr-6 leading-relaxed text-muted">{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      <footer className="page-width flex items-center justify-between py-8 text-sm text-cherry">
        <span className="font-display text-2xl font-semibold tracking-[-.055em]">Hush Holly</span>
        <a href="#top" className="ink-link flex items-center gap-2">
          Back to top <ArrowIcon className="size-4 -rotate-90" />
        </a>
      </footer>
    </>
  )
}
