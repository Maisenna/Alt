import numpy as np

from dronedetect.vision.detector import Box, CameraNode


class FakeBackend:
    def __init__(self, boxes):
        self.boxes = boxes

    def detect(self, frame):
        return self.boxes


def test_bearing_from_box_position():
    frame = np.zeros((512, 640, 3), np.uint8)
    node = CameraNode(FakeBackend([Box("drone", 0.9, 0, 200, 20, 220), Box("drone", 0.9, 620, 200, 640, 220),
                                   Box("bird", 0.99, 300, 200, 340, 220), Box("drone", 0.1, 300, 0, 340, 20)]),
                      "cam", heading_deg=350, hfov_deg=60)
    dets = node.process(frame, 0.0)
    assert len(dets) == 2  # bird and low-confidence box dropped
    assert abs(dets[0].bearing_deg - (350 - 30 + 30 * 10 / 320)) < 1e-6
    assert abs(dets[1].bearing_deg - (20 - 30 * 10 / 320)) < 1e-6  # wraps past north
