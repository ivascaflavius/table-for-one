"""The table top, and what the boards are lined and framed with."""
import cv2
import numpy as np
from page import clear, shrink
from place import IMAGES, ORIGINALS


def save(name, im, quality=72):
    cv2.imwrite(f'{IMAGES}{name}.webp', np.clip(im, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, quality])


def calm(im, mean, contrast, wide=60):
    """Towards one colour, so that what lies on it stands out. Broad light and shade go most."""
    f = im.astype(np.float32)
    small = cv2.resize(f, None, fx=0.25, fy=0.25, interpolation=cv2.INTER_AREA)
    broad = cv2.resize(cv2.GaussianBlur(small, (0, 0), wide / 4), (f.shape[1], f.shape[0]))
    return np.array(mean, np.float32) + (f - broad) * contrast + (broad - f.mean((0, 1))) * contrast * 0.55


# ---- the table. Every plank is slid along by a different amount; where its ends
# meet there's a gap, with the nails beside it, as on a real table.
table = cv2.imread(ORIGINALS + 'table.jpg')
k = table.shape[1] / 2352
W = 1500
planks = []
for (top, bottom), slide in zip(((6, 508), (528, 1012), (1032, 1560)), (0.12, 0.64, 0.38)):
    plank = table[int(top * k):int(bottom * k)]
    plank = cv2.resize(plank, (W, 312), interpolation=cv2.INTER_AREA)
    plank = calm(plank, (38, 62, 96), 0.72)
    plank[:, :2] *= 0.35
    plank[:, -2:] *= 0.35
    plank[:, 2:4] *= 0.8
    plank[:2] = plank[:2] * 0.7 + 34  # a little light on the upper edge
    plank[-3:] *= 0.62
    planks += [np.roll(plank, int(W * slide), axis=1), np.full((4, W, 3), (9, 15, 24), np.float32)]
save('table', np.vstack(planks), 66)

# ---- samples, without their edges
sheet = cv2.imread(ORIGINALS + 'surfaces.jpg')
k = sheet.shape[1] / 2352
def sample(x, y, w=500, h=500, size=520):
    one = sheet[int(y * k):int((y + h) * k), int(x * k):int((x + w) * k)]
    return cv2.resize(one, (size, round(size * h / w)), interpolation=cv2.INTER_AREA)
save('felt', calm(sample(195, 195, 490, 490), (56, 80, 32), 0.8))
save('leather', calm(sample(1660, 195, 490, 490), (28, 48, 92), 0.85))
save('slate', calm(sample(215, 905, 450, 450), (54, 50, 47), 0.8), 78)
save('brass', calm(sample(920, 870, 505, 505, 420), (78, 158, 206), 0.9))
damask = calm(sample(937, 247, 475, 443, 300), (48, 34, 118), 0.5)
save('linen', damask, 78)

wood = cv2.imread(ORIGINALS + 'planks.jpg')
m = wood.shape[1] / 2212
one = cv2.resize(wood[int(1130 * m):int(1460 * m), int(300 * m):int(1910 * m)], (800, 164), interpolation=cv2.INTER_AREA)
one = calm(one, (38, 62, 96), 0.9, 40)
save('walnut', np.hstack([one, one[:, ::-1]]), 72)  # and back again, so it repeats

# ---- frames, each 440 square. style.css says how much of one is corner.
frames = clear(cv2.imread(ORIGINALS + 'frames.jpg'))
k = frames.shape[1] / 2352
for i, name in enumerate(('brass', 'silver', 'gilded', 'leather', 'mahogany', 'walnut')):
    x, y = 60 + (i % 3) * 752, 50 + (i // 3) * 752
    one = frames[int(y * k):int((y + 725) * k), int(x * k):int((x + 725) * k)]
    ys, xs = np.where(one[..., 3] > 60)
    cv2.imwrite(f'{IMAGES}frame-{name}.webp', shrink(one[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 440, 440), [cv2.IMWRITE_WEBP_QUALITY, 82])
