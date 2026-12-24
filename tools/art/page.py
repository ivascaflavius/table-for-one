"""Taking pictures off their white page."""
import cv2
import numpy as np


def clear(im, white=243):
    """The picture with the page made see-through: outside, and in holes that are as white as the page."""
    f = im.astype(np.float32)
    low = f.min(2)
    page = (low > white).astype(np.uint8)
    count, spots, stats, _ = cv2.connectedComponentsWithStats(page, connectivity=4)
    edge = set(np.unique(np.concatenate([spots[0], spots[-1], spots[:, 0], spots[:, -1]]))) - {0}
    gone = np.isin(spots, list(edge))
    for i in range(1, count):
        if i not in edge and stats[i, 4] > 60 and low[spots == i].mean() > 248:
            gone |= spots == i
    gone = gone.astype(np.uint8)
    near = (cv2.dilate(gone, np.ones((5, 5), np.uint8)) > 0) & (gone == 0)
    a = np.where(gone > 0, 0, 1).astype(np.float32)
    a[near] = np.clip((255 - low[near]) / 80, 0, 1)
    solid = a[..., None]
    colour = np.where(solid > 0.02, (f - 255 * (1 - solid)) / np.maximum(solid, 0.02), f)
    # Crumbs of the page that were just not white enough.
    n, spots, stats, _ = cv2.connectedComponentsWithStats((a > 0.05).astype(np.uint8))
    small = np.isin(spots, [i for i in range(1, n) if stats[i, 4] < 400])
    a[small] = 0
    return np.dstack([np.clip(colour, 0, 255), a * 255]).astype(np.uint8)


def shrink(im, w, h):  # premultiplied, so edges stay clean
    f = im.astype(np.float32)
    a = f[..., 3:] / 255
    f[..., :3] *= a
    f = cv2.resize(f, (w, h), interpolation=cv2.INTER_AREA)
    f[..., :3] /= np.maximum(f[..., 3:] / 255, 0.004)
    return np.clip(f, 0, 255).astype(np.uint8)


def part(sheet, x0, y0, x1, y1):
    k = sheet.shape[1] / 2352
    return sheet[int(y0 * k):int(y1 * k), int(x0 * k):int(x1 * k)].copy()


def shaded(im, drop=5, blur=4, strength=0.45):
    """With a soft shadow below it, inside the same picture."""
    a = im[..., 3].astype(np.float32) / 255
    under = cv2.GaussianBlur(cv2.warpAffine(a, np.float32([[1, 0, 1], [0, 1, drop]]), (a.shape[1], a.shape[0])), (0, 0), blur) * strength
    whole = a + under * (1 - a)
    f = im.astype(np.float32)
    f[..., :3] = f[..., :3] * (a / np.maximum(whole, 0.004))[..., None] + np.array([8, 14, 24]) * (1 - a / np.maximum(whole, 0.004))[..., None]
    f[..., 3] = whole * 255
    return np.clip(f, 0, 255).astype(np.uint8)


def tinted(im, dark, light, where=None):
    """The same shading in another colour."""
    f = im.astype(np.float32)
    g = (f[..., :3] @ np.array([0.114, 0.587, 0.299], np.float32))[..., None] / 255
    new = np.array(dark, np.float32) * (1 - g) + np.array(light, np.float32) * g
    w = 1 if where is None else where[..., None]
    f[..., :3] = f[..., :3] * (1 - w) + new * w
    return np.clip(f, 0, 255).astype(np.uint8)


def fitted(im, side, w, h=None):
    """In the middle of a square, no larger than w by h."""
    k = min(w / im.shape[1], (h or w) / im.shape[0])
    im = shrink(im, max(1, round(im.shape[1] * k)), max(1, round(im.shape[0] * k)))
    out = np.zeros((side, side, 4), np.uint8)
    y, x = (side - im.shape[0]) // 2, (side - im.shape[1]) // 2
    out[y:y + im.shape[0], x:x + im.shape[1]] = im
    return out
