"""Plain paper, drawn by numbers."""
import cv2
import numpy as np
from place import IMAGES

SIZE = 320
random = np.random.default_rng(7)


def noise(spread):
    wide = np.tile(random.normal(size=(SIZE, SIZE)).astype(np.float32), (3, 3))  # so that it repeats
    n = cv2.GaussianBlur(wide, (0, 0), spread)[SIZE:2 * SIZE, SIZE:2 * SIZE]
    return (n - n.mean()) / n.std()


shade = 0.97 + 0.012 * noise(0.8) + 0.016 * noise(18)
cv2.imwrite(IMAGES + 'paper.webp', np.clip(np.dstack([shade * 217, shade * 240, shade * 250]), 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 70])
