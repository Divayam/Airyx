def analyze_metrics(metrics: dict, condition: str = "general") -> tuple:
    # Rule-based scoring fallback for MVP (weights tuned for general vocal health)
    jitter_score = max(0, 100 - (metrics["jitter"] * 5000))
    shimmer_score = max(0, 100 - (metrics["shimmer"] * 1500))
    hnr_score = min(100, max(0, (metrics["hnr"] + 10) * 4))
    rate_score = 100 if 2.5 < metrics["speech_rate"] < 6.0 else 75
    pause_score = max(0, 100 - (metrics["pause_ratio"] * 200))
    
    # Weighted sum
    overall = (jitter_score * 0.25 + shimmer_score * 0.20 + hnr_score * 0.25 + rate_score * 0.15 + pause_score * 0.15)
    
    # Interpretation logic
    interp = "Your voice metrics are stable compared to baseline."
    if metrics["breathiness"] > 0.4 and condition in ["Asthma", "Post-stroke complications"]:
        interp = "Increased breathiness detected. Consider monitoring respiratory patterns."
    elif metrics["jitter"] > 0.02 and condition in ["Parkinson's disease", "Neurological disorders"]:
        interp = "Slight vocal tremor detected. Track progression over next few days."
    elif overall < 65:
        interp = "Significant deviation from baseline. Recommend clinical review."
    elif overall < 80:
        interp = "Minor fluctuations observed. Continue daily check-ins."
        
    return round(overall, 1), interp
