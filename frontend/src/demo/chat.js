const ANSWERS = [
  [/lead|mentor/i, 'The design system move is your best example. You brought 40 screens onto shared components together with the design team, and you mentored two junior developers along the way.\n\nIf they ask for a number, use the 40 screens.\n\nSource: Lina_Haddad_CV.pdf, Checkout_rebuild.md'],
  [/summar/i, 'You are a frontend developer with four years of experience, mostly in React and TypeScript. You are strongest where engineering meets design: a checkout rebuild, a design system migration and an accessibility checklist the whole company uses. You work in English and Arabic, with B1 German.\n\nSource: Lina_Haddad_CV.pdf'],
  [/interview|practi[sc]e/i, 'Let’s practise. First question, and take your time:\n\n“Tell me about a project where you had to improve something that already worked.”\n\nA hint from your own documents: the product page you took from 4.1 to 1.6 seconds fits this well. Say what was slow, how you found out, what you changed, and how you knew it helped.'],
  [/follow|email/i, 'Here is a short follow-up:\n\n“Hello, I applied for the role two weeks ago and wanted to check whether you need anything else from me. I’m still very interested, especially in the design system work you described. Kind regards, Lina”'],
  [/highlight|frontend|strength/i, 'Lead with three things: the React and TypeScript checkout rebuild, the load time you cut from 4.1 to 1.6 seconds, and the accessibility checklist. Each one shows a result, not just a tool.\n\nSource: Lina_Haddad_CV.pdf'],
  [/gap|weak|german/i, 'The two gaps that come up most are backend experience and German. Your CV shows B1, and many Berlin posts ask for B2 or higher. Mention your current course if you are taking one.\n\nSource: Lina_Haddad_CV.pdf'],
]
const FALLBACK = 'This is the demo, so I only have a few prepared answers about Lina’s sample CV. Try asking about leadership, strengths, gaps, a summary or interview practice.\n\nWith your own account, answers come from your documents.'

/** Types a prepared answer, word by word. */
export async function demoChat({ message, onDelta, signal }) {
  const answer = ANSWERS.find(([pattern]) => pattern.test(message))?.[1] ?? FALLBACK
  await new Promise(resolve => setTimeout(resolve, 600))
  for (const word of answer.split(/(?<=\s)/)) {
    signal?.throwIfAborted()
    onDelta(word)
    await new Promise(resolve => setTimeout(resolve, 28))
  }
}
