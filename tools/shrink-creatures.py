import glob, json, os
from PIL import Image, ImageChops, ImageFilter
# python3 tools/shrink-creatures.py  (needs Pillow). Run it after cut-creatures.py.
# Makes smaller copies of each drawing in public/sea/small, named by their real width, and writes src/lib/drawings.json:
# every file with the size read back from it. The page builds its `srcset` from that list, so it can't claim a wrong width.
SMALL, LIST = 'public/sea/small', 'src/lib/drawings.json'
os.makedirs(SMALL, exist_ok=True)
for old in glob.glob(f'{SMALL}/*.webp'): os.remove(old)
drawings = {}
for file in sorted(glob.glob('public/sea/*.webp')):
    name = os.path.basename(file)[:-5]; im = Image.open(file); files = []
    # A drawing is shown whole inside a 5:4 box, so a tall one is limited by its height. These are the boxes to fill.
    for box in (160, 300, 440):
        k = min(box / im.width, box * 0.8 / im.height)
        # A copy that is hardly smaller than the drawing itself is no use.
        if k > 0.9: continue
        width = round(im.width * k); path = f'{SMALL}/{name}-{width}.webp'
        # Shrinking with the see-through part multiplied in keeps dark or pale fringes off the fine lines.
        small = im.convert('RGBa').resize((width, round(im.height * k)), Image.LANCZOS)
        # Hairlines fade when they are averaged with the paper. This brings them back to the strength they have in the drawing.
        *ink, alpha = small.filter(ImageFilter.UnsharpMask(radius=0.7, percent=70, threshold=0)).split()
        small = Image.merge('RGBa', [*(ImageChops.darker(c, alpha) for c in ink), alpha]).convert('RGBA')
        small.save(path, quality=82, alpha_quality=80, method=6); files.append(path)
    drawings[name] = [dict(zip(('file', 'width', 'height'), (os.path.relpath(f, 'public/sea'), *Image.open(f).size))) for f in [*files, file]]
with open(LIST, 'w') as f:
    f.write('{\n' + ',\n'.join(f'  {json.dumps(n)}: {json.dumps(d)}' for n, d in drawings.items()) + '\n}\n')
print(sum(map(len, drawings.values())), 'files,', sum(os.path.getsize(f) for f in glob.glob(f'{SMALL}/*')) // 1024, 'KB of small copies')
