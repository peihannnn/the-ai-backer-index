// A shared link promises one piece of evidence. When that record has left our data, the page has to say so.

/** 'not asked': the address names no record. 'found': the one it names is here. 'gone': it names one that is not. */
export type RecordCheck = 'not asked' | 'found' | 'gone'

export function checkRecord(records: { key: string }[], asked: string | null | undefined): RecordCheck {
  if (!asked) return 'not asked'
  return records.some((record) => record.key === asked) ? 'found' : 'gone'
}

/** What a page says when the record is gone. company: which side of a comparison it was on. instead: another record is shown in its place. */
export function goneNotice(company: string | null, instead: boolean): string {
  const gone = `The ${company ? `${company} record` : 'record'} in this link is no longer in our data.`
  return instead ? `${gone} This is another one we have for the same relationship.` : gone
}
