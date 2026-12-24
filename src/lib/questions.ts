import type { Pair } from './summary.ts'

/** The guided comparisons on the homepage. Only the words and the pairs are written by hand: every number is counted from the
 *  data, and test/questions.test.ts fails if new data makes a question untrue. */
export const QUESTIONS: (Pair & { ask: string })[] = [
  { left: 'openai', right: 'anthropic', ask: 'Which two companies share the most investors?' },
  { left: 'anthropic', right: 'mistral-ai', ask: 'After OpenAI, who shares the most with Anthropic?' },
  { left: 'moonshot-ai-kimi', right: 'minimax', ask: 'Do direct competitors share backers?' },
  { left: 'cohere', right: 'thinking-machines-lab', ask: 'Do the same chip makers back different labs?' },
  { left: 'nuro', right: 'wayve', ask: 'Which robotics and vehicle companies overlap most?' },
]
