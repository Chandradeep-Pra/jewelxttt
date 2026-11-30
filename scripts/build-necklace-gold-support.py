"""Build solid connecting gold from ornament positions, never photographed shadows.

Requires numpy/opencv-python only when regenerating this committed geometry description.
Raised rolled settings and front granules are separate, higher-detail meshes.
"""
import json
from pathlib import Path
import cv2
import numpy as np

root = Path(__file__).resolve().parents[1]
trace = json.loads((root / 'src/data/necklaceDesign.json').read_text())
width, height = trace['imageSize']
layout = np.zeros((height, width), np.uint8)
for stone in trace['stones']:
    cv2.fillPoly(layout, [np.array(stone['contour'], np.int32)], 255)

# Grow the physical settings, then bridge the small gaps between adjoining ornaments.
layout = cv2.dilate(layout, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17)))
layout = cv2.morphologyEx(layout, cv2.MORPH_CLOSE,
                         cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (23, 23)))
contours, hierarchy = cv2.findContours(layout, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
regions = []
for i, contour in enumerate(contours):
    if hierarchy[0, i, 3] != -1 or cv2.contourArea(contour) < 30:
        continue
    outer = cv2.approxPolyDP(contour, 0.9, True).reshape(-1, 2)
    holes = []
    child = hierarchy[0, i, 2]
    while child != -1:
        # Only genuine large layout gaps remain open; tiny seams receive solid metal.
        if cv2.contourArea(contours[child]) > 160:
            hole = cv2.approxPolyDP(contours[child], 0.9, True).reshape(-1, 2)
            if len(hole) >= 3:
                holes.append(hole.tolist())
        child = hierarchy[0, child, 0]
    regions.append({'outer': outer.tolist(), 'holes': holes})
result = {'method': 'Solid gallery from expanded stone outlines and local joins; no colour mask.',
          'regions': regions}
destination = root / 'src/data/necklaceGoldSupport.json'
destination.write_text(json.dumps(result, separators=(',', ':')), encoding='utf8')
print(json.dumps({'regions': len(regions), 'bytes': destination.stat().st_size}))
