import cv2
import numpy as np

def extract_frame(video_path):

    cap = cv2.VideoCapture(video_path)
    success, frame = cap.read()
    cap.release()

    if not success:
        return None

    frame = cv2.resize(frame, (224, 224))
    frame = frame / 255.0

    return np.array(frame)
