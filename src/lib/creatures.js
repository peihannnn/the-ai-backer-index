import DRAWINGS from './drawings.json' with { type: 'json' }

// No page uses this any more. It waits here, with its pictures, for the cleanup that removes them.
// Which sea creature stands for a company, and how it is posed, so that few tiles look alike.
// To add a species, put its picture in public/sea and its name in the list for its type.
// The family stands for the type of company, and why says how. Which member of the family a company gets is only for variety.
export const KINDS = {
  Investors: { family: 'Octopus family', why: 'with arms in many companies', species: ['octopus', 'nautilus', 'squid', 'dumbo', 'cuttlefish'] },
  'Big tech': { family: 'Whales', why: 'the giants of the sea', species: ['whale', 'orca', 'narwhal'] },
  'Model labs': { family: 'Jellyfish', why: 'carried along by funding', species: ['jellyfish', 'lionsmane', 'manowar'] },
  'Chips & hardware': { family: 'Crabs', why: 'the hardware, with a hard shell', species: ['crab'] },
  'Cloud & data': { family: 'Coral', why: 'the reef that others live on', species: ['coral'] },
  Applications: { family: 'Fish', why: 'living around the reef', species: ['fish', 'lionfish', 'angelfish'] },
  'Robotics & vehicles': { family: 'Lobsters', why: 'with jointed arms and armour', species: ['lobster'] },
  'Other AI': { family: 'Rare creatures', why: 'the ones that fit no other group', species: ['seahorse', 'turtle', 'seadragon'] },
}
// Size, tilt in degrees, and shift as a share of the picture's own size.
// Never larger than its frame: enlarged or cut off, the fine lines look coarse.
const POSES = [[1, 0, 0, 0], [0.86, -10, 0, 0], [0.94, 7, 0, 0], [0.8, 16, 0, 0], [0.97, -5, 0, 0], [0.84, 10, 0, 0], [0.9, -15, 0, 0]]

// What an <img> needs to load the smallest file that is still sharp. The widths are the files' own, listed by tools/shrink-creatures.py.
const full = (files) => files.at(-1)
export function picture(species) {
  const files = DRAWINGS[species], { width, height } = full(files)
  return { src: `./sea/${full(files).file}`, srcset: files.map((f) => `./sea/${f.file} ${f.width}w`).join(', '),
    // How wide the drawing itself is, in CSS pixels, when it is shown whole in a box of this size.
    sizes: (w, h) => `${Math.ceil(Math.min(w, (h * width) / height))}px` }
}

// Neighbours in rank get different species first, then different poses.
export function creatures(atlas) {
  const out = new Map()
  for (const [group, { species }] of Object.entries(KINDS)) {
    atlas.companies.filter((c) => c.group === group).sort((a, b) => b.degree - a.degree).forEach((c, i) => {
      const turn = Math.floor(i / species.length), [size, tilt, x, y] = POSES[(turn * 3 + (i % species.length)) % POSES.length], flip = (turn + (i % species.length)) % 2
      out.set(c.id, { ...picture(species[i % species.length]), pose: `translate(${(flip ? -x : x) * 100}%, ${y * 100}%) rotate(${flip ? -tilt : tilt}deg) scale(${flip ? -size : size}, ${size})` })
    })
  }
  return out
}
