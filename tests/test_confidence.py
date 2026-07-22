import datetime
from pipeline.confidence_score import calculate_confidence

def test_confidence_very_high():
    # Severe loss (40), low NDWI (20), dry soil (15), long observation (20) -> 95
    res = calculate_confidence(
        loss_pct=0.55,
        ndwi=-0.15,
        soil_moisture_pct=42.0,
        date_start="2023-06-01",
        date_end="2023-11-01"
    )
    assert res["score"] == 95
    assert res["level"] == "very_high"
    assert len(res["factors"]) == 4
    assert "[+40 pts]" in res["factors"][0]

def test_confidence_low():
    # Negligible loss (5), high NDWI (5), saturated soil (5), short observation (5) -> 20
    res = calculate_confidence(
        loss_pct=0.05,
        ndwi=0.3,
        soil_moisture_pct=85.0,
        date_start="2023-08-01",
        date_end="2023-08-15"
    )
    assert res["score"] == 20
    assert res["level"] == "low"
