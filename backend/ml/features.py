import librosa
import numpy as np
import noisereduce as nr
import subprocess
import os

def convert_to_wav(input_path: str) -> str:
    """Convert any audio format to a proper WAV file using ffmpeg."""
    output_path = input_path.replace(".wav", "_converted.wav")
    result = subprocess.run(
        ["ffmpeg", "-y", "-i", input_path, "-ar", "16000", "-ac", "1", "-f", "wav", output_path],
        capture_output=True
    )
    if result.returncode != 0:
        raise RuntimeError(f"ffmpeg conversion failed: {result.stderr.decode()}")
    return output_path

def extract_features(file_path: str) -> dict:
    converted_path = None
    try:
        converted_path = convert_to_wav(file_path)
        y, sr = librosa.load(converted_path, sr=16000, mono=True)

        # Noise reduction
        y_red = nr.reduce_noise(y=y, sr=sr, prop_decrease=0.7)
        y_red = librosa.util.normalize(y_red)
        y_red, _ = librosa.effects.trim(y_red)

        if len(y_red) < sr * 0.5:
            raise ValueError("Audio too short after trimming")

        # F0 extraction for Jitter
        f0, voiced_flag, voiced_probs = librosa.pyin(
            y_red, fmin=librosa.note_to_hz('C2'), fmax=librosa.note_to_hz('C7')
        )
        f0_clean = f0[~np.isnan(f0)]
        jitter = float(np.std(f0_clean) / (np.mean(f0_clean) + 1e-10)) if len(f0_clean) > 10 else 0.0

        # Shimmer
        rms = librosa.feature.rms(y=y_red)[0]
        shimmer = float(np.std(rms) / (np.mean(rms) + 1e-10))

        # HNR approximation
        spec_flatness = librosa.feature.spectral_flatness(y=y_red)
        hnr = float(10 * np.log10((1 - np.mean(spec_flatness)) / (np.mean(spec_flatness) + 1e-10)))

        # Speech rate
        onset_env = librosa.onset.onset_strength(y=y_red, sr=sr)
        _, beats = librosa.beat.beat_track(onset_envelope=onset_env, sr=sr)
        duration = librosa.get_duration(y=y_red, sr=sr)
        speech_rate = float(len(beats) / duration) if duration > 0 else 0.0

        # Breathiness
        spectral_centroid = librosa.feature.spectral_centroid(y=y_red, sr=sr)
        breathiness = float(np.mean(spectral_centroid)) / 1000.0

        # Pause ratio
        silence_threshold = 0.01
        silent_frames = np.sum(np.abs(y_red) < silence_threshold)
        pause_ratio = float(silent_frames / len(y_red))

        return {
            "jitter": round(jitter, 4),
            "shimmer": round(shimmer, 4),
            "hnr": round(hnr, 2),
            "speech_rate": round(speech_rate, 2),
            "breathiness": round(breathiness, 2),
            "pause_ratio": round(pause_ratio, 2)
        }
    except Exception as e:
        print(f"Feature extraction failed: {e}")
        return None
    finally:
        if converted_path and os.path.exists(converted_path):
            os.remove(converted_path)
