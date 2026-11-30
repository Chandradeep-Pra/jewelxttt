"""Extract vector contours from the existing reference; the photograph is never modified.

Requires numpy and opencv-python. The generated JSON is committed so runtime/build need neither.
The hand-drawn jewellery boundary excludes silk/stone; colour masks separate its visible materials.
"""
import json
from pathlib import Path
import cv2
import numpy as np

root = Path(__file__).resolve().parents[1]
image = cv2.imread(str(root / 'public/assets/necklace.png'))
hsv = cv2.cvtColor(image, cv2.COLOR_BGR2HSV)
h, s, v = cv2.split(hsv)
height, width = image.shape[:2]

# Outer and inner edges measured against the actual photograph, not a repeating arc.
outer_left = [[340, 294], [298, 319], [264, 362], [240, 410], [212, 457],
              [201, 512], [203, 567], [219, 616], [243, 665], [273, 709],
              [307, 751], [347, 794], [391, 833], [438, 867], [485, 902],
              [532, 930], [574, 959], [627, 979]]
inner_left = [[354, 309], [326, 344], [309, 391], [306, 438], [313, 485],
              [327, 535], [346, 581], [373, 624], [408, 662], [448, 695],
              [490, 724], [535, 743], [578, 746], [627, 730]]
outer = outer_left + [[1254 - x, y] for x, y in outer_left[-2::-1]]
inner = inner_left + [[1254 - x, y] for x, y in inner_left[-2::-1]]
band = np.zeros((height, width), np.uint8)
cv2.fillPoly(band, [np.array(outer, np.int32)], 255)
cv2.fillPoly(band, [np.array(inner, np.int32)], 0)


def outlines(mask, minimum=70, epsilon=0.8):
    count, labels, stats, centers = cv2.connectedComponentsWithStats(mask)
    result = []
    for i in range(1, count):
        x, y, w, ht, area = stats[i]
        if area < minimum:
            continue
        component = (labels == i).astype(np.uint8) * 255
        contours, _ = cv2.findContours(component, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        contour = max(contours, key=cv2.contourArea)
        # Faceted gemstone silhouettes are convex; bridge small highlight/shadow gaps.
        contour = cv2.convexHull(contour)
        contour = cv2.approxPolyDP(contour, epsilon, True).reshape(-1, 2)
        if len(contour) < 5:
            continue
        result.append({'center': [round(float(n), 2) for n in centers[i]],
                       'area': int(area), 'contour': contour.tolist(),
                       'bounds': [int(x), int(y), int(w), int(ht)]})
    return result


white_mask = ((s < 94) & (v > 100)).astype(np.uint8) * 255
white_mask = cv2.morphologyEx(white_mask, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
stones = outlines(cv2.bitwise_and(white_mask, band), 80)
# Reject isolated silk highlights inside the coarse hand-measured boundary.
gold_neighbours = ((h >= 15) & (h <= 39) & (s > 95) & (v > 75)).astype(np.uint8)
gold_distance = cv2.distanceTransform(1 - gold_neighbours, cv2.DIST_L2, 5)
stones = [stone for stone in stones if min(
    gold_distance[y, x] for x, y in stone['contour']) < 7]
yy, xx = np.indices(h.shape)
green_mask = (((h > 43) & (h < 100) & (s > 85) & (v > 18)) &
              (xx > 95) & (xx < 1160) & (yy > 450) & (yy < 1110)).astype(np.uint8) * 255
green_mask = cv2.morphologyEx(green_mask, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
drops = outlines(green_mask, 500)

# Pearls sit outside the main gold collar; proximity to its drop fringe excludes fabric highlights.
pearl_mask = cv2.bitwise_and(white_mask, cv2.bitwise_not(band))
pearl_candidates = outlines(pearl_mask, 90)
pearls = []
for candidate in pearl_candidates:
    x, y = candidate['center']
    _, _, w, ht = candidate['bounds']
    if not (150 < x < 1100 and 470 < y < 1030 and 9 < w < 43 and 9 < ht < 43):
        continue
    distance = min(np.hypot(x - drop['center'][0], y - drop['center'][1]) for drop in drops)
    if distance < 95:
        pearls.append(candidate)

# Some central seed pearls overlap the collar boundary; these measured centres finish the fringe.
for x, y, rx, ry in [(567, 997, 18, 20), (675, 999, 18, 20)]:
    if all(np.hypot(x - p['center'][0], y - p['center'][1]) > 14 for p in pearls):
        pearls.append({'center': [x, y], 'bounds': [x-rx, y-ry, rx*2, ry*2], 'area': 900})

gold_mask = ((h >= 15) & (h <= 39) & (s > 95) & (v > 75)).astype(np.uint8) * 255
gold_mask = cv2.bitwise_and(gold_mask, band)
gold_mask = cv2.morphologyEx(gold_mask, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
gold_mask = cv2.morphologyEx(gold_mask, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
contours, hierarchy = cv2.findContours(gold_mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
gold = []
if hierarchy is not None:
    for i, contour in enumerate(contours):
        if hierarchy[0, i, 3] != -1 or cv2.contourArea(contour) < 18:
            continue
        outer_contour = cv2.approxPolyDP(contour, 0.85, True).reshape(-1, 2)
        if len(outer_contour) < 3:
            continue
        holes = []
        child = hierarchy[0, i, 2]
        while child != -1:
            if cv2.contourArea(contours[child]) > 12:
                hole = cv2.approxPolyDP(contours[child], 0.85, True).reshape(-1, 2)
                if len(hole) >= 3:
                    holes.append(hole.tolist())
            child = hierarchy[0, child, 0]
        gold.append({'outer': outer_contour.tolist(), 'holes': holes})

left_chain = [[340, 301], [362, 281], [386, 258], [407, 235], [441, 213],
              [478, 193], [519, 176], [564, 162], [610, 153], [627, 152]]
right_chain = [[925, 301], [899, 282], [874, 258], [850, 235], [817, 212],
               [779, 193], [737, 176], [691, 162], [645, 153], [627, 152]]
result = {'imageSize': [width, height], 'pixelsPerUnit': 100,
          'source': '/assets/necklace.png',
          'method': 'Measured boundaries and segmented image contours. Depth and unseen geometry are interpreted.',
          'stones': stones, 'drops': drops, 'pearls': pearls, 'gold': gold,
          'chains': [left_chain, right_chain]}
destination = root / 'src/data/necklaceTrace.json'
destination.write_text(json.dumps(result, separators=(',', ':')), encoding='utf8')
print(json.dumps({'stones': len(stones), 'drops': len(drops), 'pearls': len(pearls),
                  'goldRegions': len(gold), 'fileBytes': destination.stat().st_size}))
