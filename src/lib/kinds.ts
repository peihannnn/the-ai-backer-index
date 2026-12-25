// What kind of company each one is, in the words the site uses.
export const KINDS: Record<string, { label: string }> = {
  Investors: { label: 'Investor' }, 'Big tech': { label: 'Big tech' }, 'Model labs': { label: 'AI lab' }, 'Chips & hardware': { label: 'Chips' },
  'Cloud & data': { label: 'Cloud and data' }, Applications: { label: 'App' }, 'Robotics & vehicles': { label: 'Robots' }, 'Other AI': { label: 'Other AI' },
}
/** The old address of an industry, #/sea/who-big-tech, still shared. */
export const whoId = (group: string): string => `who-${group.toLowerCase().replace(/[^a-z]+/g, '-')}`
