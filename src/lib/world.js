// The categories a company can be in, and the short form of its name.
export const CATEGORIES = [
  { slug: 'investors', group: 'Investors', name: 'Investors', says: 'Funds and firms that put money into the others' },
  { slug: 'big-tech', group: 'Big tech', name: 'Big tech', says: 'Large companies that fund, buy, supply and compete' },
  { slug: 'chips', group: 'Chips & hardware', name: 'Chips', says: 'Makers of the processors and machines AI runs on' },
  { slug: 'ai-labs', group: 'Model labs', name: 'AI labs', says: 'Companies that build the models' },
  { slug: 'cloud', group: 'Cloud & data', name: 'Cloud and data', says: 'Computing power, data and developer tools' },
  { slug: 'apps', group: 'Applications', name: 'Apps', says: 'Products people and businesses use directly' },
  { slug: 'robotics', group: 'Robotics & vehicles', name: 'Robotics', says: 'Robots, drones and self-driving vehicles' },
  { slug: 'other', group: 'Other AI', name: 'Other AI', says: 'AI companies that fit none of the other groups' },
]

export const shortName = (c) => c.name.replace(/ \(.*/, '')
