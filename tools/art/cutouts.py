"""Cuts the hands and the memory objects out of their white pages."""
import cv2
import numpy as np
from page import clear, part, shrink
from place import IMAGES, ORIGINALS

# Three gestures across, his below yours, each with its cuff at the left edge.
hands = clear(cv2.imread(ORIGINALS + 'hands.jpg'))
rows = []
for top in (250, 885):
    row = []
    for x0, x1 in ((72, 672), (745, 1505), (1550, 2292)):
        one = part(hands, x0, top, x1, top + 430)
        cell = np.zeros((one.shape[0], int(760 * hands.shape[1] / 2352), 4), np.uint8)
        cell[:, :one.shape[1]] = one[:, :cell.shape[1]]
        row.append(shrink(cell, 380, 215))
    rows.append(np.hstack(row))
cv2.imwrite(IMAGES + 'hands.webp', np.vstack(rows), [cv2.IMWRITE_WEBP_QUALITY, 84])

objects = cv2.imread(ORIGINALS + 'objects.jpg')
k = objects.shape[1] / 2352
for x0, y0, x1, y1 in ((60, 140, 200, 290), (345, 140, 640, 290), (566, 590, 640, 720), (60, 580, 104, 720), (60, 662, 640, 720)):
    objects[int(y0 * k):int(y1 * k), int(x0 * k):int(x1 * k)] = 255  # the tram's wires and rails, too thin for a card
objects = clear(objects)
for name, box in dict(tram=(75, 150, 610, 700), boat=(645, 310, 1150, 635), turtle=(1195, 295, 1725, 660), fish=(1765, 295, 2285, 625), lantern=(330, 770, 640, 1410), cake=(915, 790, 1445, 1415), watch=(1615, 830, 2100, 1415)).items():
    one = part(objects, *box)
    ys, xs = np.where(one[..., 3] > 40)
    cv2.imwrite(name + '.png', one[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
