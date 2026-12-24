"""The string of lights and the tablecloth, for the list of what stars bring.
In the café itself both are drawn in code."""
import cv2
import numpy as np
from page import clear, shrink
from place import IMAGES, ORIGINALS


def save(name, im, width):
    ys, xs = np.where(im[..., 3] > 40)
    im = im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    cv2.imwrite(IMAGES + name + '.webp', shrink(im, width, round(im.shape[0] * width / im.shape[1])), [cv2.IMWRITE_WEBP_QUALITY, 86])


save('cloth', clear(cv2.imread(ORIGINALS + 'cloth.jpg')), 260)

lights = cv2.imread(ORIGINALS + 'lights.jpg')
k = lights.shape[1] / 2352
for x0, x1 in ((118, 160), (2192, 2234)):  # the loose tips of the hooks
    lights[int(350 * k):int(407 * k), int(x0 * k):int(x1 * k)] = 255
lights = clear(lights)
# Five bulbs are too small to see in a list. So the middle three stay, and the
# ends of the cord move in to them: each joins behind the ring of a bulb.
whole = lights.copy()
whole[:, :int(765 * k)] = 0
whole[:, int(1586 * k):] = 0
for x0, x1, by in ((600, 890, 0), (1470, 1750, 0)):  # the bulbs at both sides, without the cord beyond them
    whole[int(676 * k):int(1130 * k), int(x0 * k):int(x1 * k)] = lights[int(676 * k):int(1130 * k), int(x0 * k):int(x1 * k)]
beyond = np.zeros(lights.shape[:2], np.uint8)
cv2.fillPoly(beyond, [np.int32(np.array([(590, 560), (752, 660), (752, 712), (590, 712)]) * k), np.int32(np.array([(1601, 712), (1601, 660), (1760, 560), (1760, 712)]) * k)], 1)
whole[beyond > 0] = 0
for x0, x1, dx in ((60, 372, 385), (1980, 2290, -385)):
    end = np.zeros_like(lights)
    box = np.s_[int(350 * k):int(590 * k), int(x0 * k):int(x1 * k)]
    end[box] = lights[box]
    corner = np.array([(300, 548), (372, 590), (300, 590)] if dx > 0 else [(1980, 590), (2050, 548), (2050, 590)])
    cv2.fillPoly(end, [np.int32(corner * k)], (0, 0, 0, 0))
    end = cv2.warpAffine(end, np.float32([[1, 0, dx * k], [0, 1, 129 * k]]), (end.shape[1], end.shape[0]))
    whole = np.where(whole[..., 3:] >= end[..., 3:], whole, end)
# Clear glass is the colour of the paper it lies on, so these are lit: warmer
# where the glass is light, and left alone in the ink and brass.
light = np.clip((whole[..., :3].astype(np.float32).mean(2) - 130) / 70, 0, 1)[..., None]
whole[..., :3] = whole[..., :3] * (1 - light * (1 - np.array([0.42, 0.84, 1.03], np.float32))).clip(0, 1.03).clip(max=255 / np.maximum(whole[..., :3], 1))
save('lights', whole, 300)
