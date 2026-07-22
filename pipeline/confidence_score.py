import datetime

def calculate_confidence(
    loss_pct: float,
    ndwi: float,
    soil_moisture_pct: float,
    date_start,
    date_end
) -> dict:
    """
    Computes an explainable decision-support confidence score (0-100)
    for crop-loss recommendations based on multi-source satellite indicators.
    """
    ndvi_points = 0
    ndwi_points = 0
    sar_points = 0
    baseline_points = 0
    factors = []

    # 1. NDVI Loss Evidence (Max 40 points)
    if loss_pct >= 0.50:
        ndvi_points = 40
        factors.append("Severe vegetation index drop (NDVI loss >= 50%) [+40 pts]")
    elif loss_pct >= 0.30:
        ndvi_points = 30
        factors.append("Significant vegetation index drop (NDVI loss >= 30%) [+30 pts]")
    elif loss_pct >= 0.15:
        ndvi_points = 15
        factors.append("Minor vegetation index drop (NDVI loss >= 15%) [+15 pts]")
    else:
        ndvi_points = 5
        factors.append("Negligible vegetation index drop (NDVI loss < 15%) [+5 pts]")

    # 2. NDWI / Water Stress Evidence (Max 20 points)
    if ndwi < -0.1:
        ndwi_points = 20
        factors.append("Confirmed vegetation water stress (NDWI < -0.1) [+20 pts]")
    elif ndwi < 0.0:
        ndwi_points = 15
        factors.append("Moderate vegetation moisture deficit (NDWI < 0.0) [+15 pts]")
    elif ndwi <= 0.2:
        ndwi_points = 10
        factors.append("Normal/mild vegetation moisture status (NDWI <= 0.2) [+10 pts]")
    else:
        ndwi_points = 5
        factors.append("High vegetation moisture / saturated (NDWI > 0.2) [+5 pts]")

    # 3. SAR Soil Moisture Evidence (Max 20 points)
    if soil_moisture_pct < 30.0:
        sar_points = 20
        factors.append("Critical soil drought state (Moisture < 30%) [+20 pts]")
    elif soil_moisture_pct < 50.0:
        sar_points = 15
        factors.append("Low soil moisture level (Moisture < 50%) [+15 pts]")
    elif soil_moisture_pct < 70.0:
        sar_points = 10
        factors.append("Optimal soil moisture level (Moisture 50-70%) [+10 pts]")
    else:
        sar_points = 5
        factors.append("High soil moisture / saturated (Moisture > 70%) [+5 pts]")

    # 4. Seasonal Baseline / Historical Consistency (Max 20 points)
    try:
        if isinstance(date_start, str):
            start = datetime.datetime.strptime(date_start, "%Y-%m-%d").date()
        else:
            start = date_start
            
        if isinstance(date_end, str):
            end = datetime.datetime.strptime(date_end, "%Y-%m-%d").date()
        else:
            end = date_end
            
        days = (end - start).days
    except Exception:
        days = 150

    if days >= 90:
        baseline_points = 20
        factors.append(f"Strong baseline timeframe ({days} days observation) [+20 pts]")
    elif days >= 45:
        baseline_points = 10
        factors.append(f"Moderate baseline timeframe ({days} days observation) [+10 pts]")
    else:
        baseline_points = 5
        factors.append(f"Short baseline timeframe ({days} days observation) [+5 pts]")

    score = ndvi_points + ndwi_points + sar_points + baseline_points
    
    if score >= 85:
        level = "very_high"
    elif score >= 65:
        level = "high"
    elif score >= 40:
        level = "medium"
    else:
        level = "low"

    return {
        "score": score,
        "level": level,
        "factors": factors
    }
