import Reveal from '../../ui/Reveal'
import { Container } from '../../ui/Layout'

const MOMENTS = [
  { when: 'Tuesday, 8:40', title: 'You find a job on the train', body: 'Copy the post, paste it into Sumud. No need to tidy it up first.' },
  { when: '8:41', title: 'It comes back with an 88', body: 'Five things you can prove, two you can’t. If it had said 45, you’d have saved yourself an evening.' },
  { when: '8:44', title: 'There’s a draft', body: 'You change the second sentence, because you know something Sumud doesn’t. Then you download the PDF.' },
  { when: '8:50', title: 'Sent, and your tree has a new sprig', body: 'The application moves to your board with its score, the post and the letter, so you’ll know what you wrote when they call.' },
  { when: 'Ten days later', title: 'Nobody has answered', body: 'Sumud noticed. A short follow-up is already written, waiting for your name.' },
]

/** One application from start to follow-up, told in order. */
export default function Tuesday() {
  return (
    <section id="how-it-works" className="border-t border-hairline py-24 md:py-32">
      <Container className="grid grid-cols-1 gap-x-16 gap-y-14 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 className="t-display t-h2">Ten minutes on a Tuesday</h2>
          <p className="t-lead mt-5 max-w-[26rem]">One application, from the moment you see it to the moment someone should have answered.</p>
        </div>
        <ol className="moments">
          {MOMENTS.map(({ when, title, body }) => (
            <Reveal as="li" key={title} className="moment">
              <p className="text-[14.5px] text-fg-2">{when}</p>
              <h3 className="t-display mt-2 text-[clamp(1.4rem,1.2rem+0.8vw,1.85rem)] leading-tight">{title}</h3>
              <p className="mt-3 max-w-[52ch] text-[16.5px] leading-relaxed text-fg-2">{body}</p>
            </Reveal>
          ))}
        </ol>
      </Container>
    </section>
  )
}
