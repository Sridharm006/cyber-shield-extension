import random

def analyze_frame(frame_array):
    """
    Simulated Deepfake Detection Logic.
    Replace later with real ML model.
    """

    fake_probability = random.uniform(0, 1)

    if fake_probability > 0.7:
        label = "Deepfake Detected"
    else:
        label = "Authentic"

    return {
        "label": label,
        "confidence": round(fake_probability * 100, 2)
    }
