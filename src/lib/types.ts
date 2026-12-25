// The shape of the dataset in public/data. test/types.test.ts checks these against the real files.

export type LinkType = 'investment' | 'supply' | 'partnership' | 'acquisition' | 'ownership' | 'people' | 'rival' | 'legal' | /** Someone says one invested in the other, and we could not confirm it. Never counted as an investment. */ 'unconfirmed'

export interface Company {
  id: string
  name: string
  group: string
  /** Other names the same company goes by, including its own. */
  names: string[]
  /** How many companies it is linked to. */
  degree: number
}

export interface Citation {
  url: string
  title: string
  publisher: string
  date: string
  /** What this source proves, when a record needs two. */
  gives?: string
  /** The same page in the Internet Archive, when the original may not open. */
  archive?: string
}

interface RecordBase {
  /** The key its address had before its words or its type were changed, so that shared links still open it. */
  key?: string
  type: LinkType
  from: string
  to: string
  year: number | null
  /** True when only the press says so. */
  reported: boolean
  cited: Citation[]
  /** Reports of the same funding round share this id. */
  roundId?: string
  /** Which stage of that round this record is about. The company's own page about it is in FundingRounds. */
  stage?: 'announced' | 'closed'
  /** Money that was promised or proposed when the source was written, not yet invested. */
  standing?: 'commitment' | 'term sheet' | 'proposed'
  /** This investor's part. Without an amount, only the terms of the one in the record's words. */
  contribution?: { amount?: string; status?: 'committed'; condition?: string }
  /** Our own sentence about the terms of the money. */
  detail?: string
  /** What is known since the record was written. The record itself, and the terms in `contribution`, stay as they were. */
  latest?: { status: 'completed'; amount: string; date: string; instalments: { amount: string; when: string }[] }
  /** Sources we added. The record's own citations stay in `cited`. */
  support?: Citation[]
}
/** What a company said about one round at one stage. Never one investor's money, and never proof of payment. */
export interface RoundStage { date: string; amount: string; kind: string; valuation: string; basis: 'pre-money' | 'post-money'; source: Citation }
export type FundingRounds = Record<string, Partial<Record<'announced' | 'closed', RoundStage>>>
/** The exact words of a page. */
export interface Quotation extends RecordBase { quote: string; page: string; pageUrl: string; note?: never }
/** Our own summary of a source. Never to be shown as a quotation. */
export interface EditorialNote extends RecordBase { note: string; date?: string; /** The round the note is about, and its whole size. Never one investor's part. */ round?: { name: string; total: string }; quote?: never }
export type EvidenceRecord = Quotation | EditorialNote

export const isQuotation = (e: EvidenceRecord): e is Quotation => typeof e.quote === 'string'

/** One direction of one kind of tie. `evidence` holds positions in evidence.json. */
export interface Link { type: LinkType; from: string; to: string; evidence: number[]; /** Keys of records whose shared addresses still call them investments. */ moved?: string[] }

/** The counts of the last build, from pipeline/3-build.mjs. */
export interface Stats { companies: number; linked: number; pairs: number; evidence: number; quotes: number; kept: number; /** Kept quotes whose page has since been deleted. Our own notes stand in for them. */ replaced: number; named: number; manual: number; sentences: number; reviewed: number; rejected: number; relabelled: number; collected: string }

/** What buildAtlas returns, as far as TypeScript files use it so far. */
export interface Atlas { stats: Stats; companies: Company[]; links: Link[]; byId: Map<string, Company>; linksOf: Map<string, Link[]>; fundingRounds: FundingRounds; evidenceVersion: string }

/** Where the evidence file is. It arrives after the companies, and every page works without it. */
export type EvidenceState = 'loading' | 'failed' | 'retrying' | 'ready'
