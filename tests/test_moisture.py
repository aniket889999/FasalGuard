from pipeline.moisture import estimate_soil_moisture, compute_ndwi, compute_water_deficit, detect_phenological_stage, classify_alert_level

def test_soil_moisture_dry():
    assert estimate_soil_moisture(-25.0, -30.0) == 0.0

def test_soil_moisture_saturated():
    assert estimate_soil_moisture(-5.0, -10.0) == 100.0

def test_soil_moisture_moderate():
    result = estimate_soil_moisture(-16.5, -22.0)
    assert 30 < result < 60

def test_ndwi_wet():
    result = compute_ndwi(0.15, 0.05)
    assert result > 0

def test_ndwi_dry():
    result = compute_ndwi(0.05, 0.35)
    assert result < 0

def test_water_deficit_low_moisture():
    deficit = compute_water_deficit(20.0, "wheat", "flowering")
    assert deficit > 10

def test_water_deficit_high_moisture():
    deficit = compute_water_deficit(80.0, "wheat", "flowering")
    assert deficit == 0.0

def test_phenological_stage_sowing():
    assert detect_phenological_stage(0.15, 150, "wheat") == "sowing"

def test_phenological_stage_flowering():
    assert detect_phenological_stage(0.62, 200, "wheat") == "flowering"

def test_alert_level_critical():
    assert classify_alert_level(60.0) == "critical"

def test_alert_level_none():
    assert classify_alert_level(0.0) == "none"
