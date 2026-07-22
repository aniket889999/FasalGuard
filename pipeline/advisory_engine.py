import logging
from datetime import datetime, date, timedelta
from pipeline.moisture import (
    estimate_soil_moisture,
    compute_ndwi,
    compute_water_deficit,
    detect_phenological_stage,
    classify_alert_level
)
from pipeline.crop_classifier import CropClassifier
from pipeline.gee_client import get_gee_client, MockGEEClient

logger = logging.getLogger(__name__)

ADVISORY_TEMPLATES = {
  "english": {
    "none":     "✅ Soil moisture is adequate. No irrigation needed for the next 3 days.",
    "low":      "🌱 Slight moisture stress detected. Consider light irrigation of {deficit:.0f}mm if no rain expected.",
    "medium":   "💧 Moderate water deficit of {deficit:.0f}mm. Irrigate within 2 days for optimal {stage} stage growth.",
    "high":     "⚠️ High water stress! Apply {deficit:.0f}mm irrigation immediately. Crop at risk during {stage} stage.",
    "critical": "🚨 CRITICAL: Severe drought stress. Emergency irrigation of {deficit:.0f}mm required NOW. Crop loss imminent."
  },
  "hindi": {
    "none":     "✅ मिट्टी में पर्याप्त नमी है। अगले 3 दिनों में सिंचाई की जरूरत नहीं।",
    "low":      "🌱 हल्की नमी की कमी है। यदि बारिश नहीं है तो {deficit:.0f}mm हल्की सिंचाई करें।",
    "medium":   "💧 {deficit:.0f}mm पानी की कमी है। {stage} अवस्था में 2 दिन में सिंचाई करें।",
    "high":     "⚠️ अधिक जल तनाव! तुरंत {deficit:.0f}mm सिंचाई करें। {stage} अवस्था में फसल खतरे में।",
    "critical": "🚨 अत्यधिक सूखा तनाव! अभी {deficit:.0f}mm आपातकालीन सिंचाई करें। फसल नुकसान होने वाला है।"
  }
}

STAGE_HINDI = {
    "sowing": "बुवाई",
    "vegetative": "वानस्पतिक",
    "flowering": "पुष्पन",
    "maturity": "परिपक्वता",
    "harvest": "कटाई"
}

def run_irrigation_advisory(
    geojson_polygon: dict,
    crop_type: str = None,
    area_ha: float = 1.0,
    observation_date: str = None,
) -> dict:
    """
    Full irrigation advisory pipeline:
    1. Get mock/real satellite values (Sentinel-1 SAR + Sentinel-2 optical)
    2. Compute NDWI, soil moisture, water deficit
    3. Detect crop type (if not provided) and phenological stage
    4. Generate alert level and advisory text in English + Hindi
    5. Return complete advisory dict
    """
    # 1. Parse date and day of year
    if observation_date:
        try:
            obs_dt = datetime.strptime(observation_date, "%Y-%m-%d").date()
        except ValueError:
            obs_dt = date.today()
    else:
        obs_dt = date.today()
        
    day_of_year = obs_dt.timetuple().tm_yday

    # Set mock default satellite values
    sentinel1_vv = -16.5
    sentinel1_vh = -22.0
    ndvi = 0.55
    green_reflectance = 0.08
    nir_reflectance = 0.35
    liss3_band3 = None
    liss3_band4 = None

    # Try fetching real values from GEE client if not mock
    client = get_gee_client()
    if not isinstance(client, MockGEEClient):
        try:
            date_end = obs_dt.strftime("%Y-%m-%d")
            date_start = (obs_dt - timedelta(days=30)).strftime("%Y-%m-%d")
            # Fetch real NDVI
            ndvi = client.get_ndvi_for_plot(geojson_polygon, date_start, date_end)
        except Exception as e:
            logger.warning(f"GEE real telemetry fetch failed: {e}. Falling back to default mock indicators.")

    # 2. Perform Calculations
    soil_moisture_pct = estimate_soil_moisture(sentinel1_vv, sentinel1_vh)
    ndwi = compute_ndwi(green_reflectance, nir_reflectance)
    
    # 3. Detect crop type and stage
    classifier = CropClassifier()
    crop_type_detected = classifier.classify(ndvi, ndwi, sentinel1_vv, sentinel1_vh)
    
    final_crop = crop_type if crop_type else crop_type_detected
    phenological_stage = detect_phenological_stage(ndvi, day_of_year, final_crop)
    
    # Calculate deficit & alerts
    water_deficit_mm = compute_water_deficit(soil_moisture_pct, final_crop, phenological_stage)
    alert_level = classify_alert_level(water_deficit_mm)

    # 4. Generate advisory text templates
    stage_eng = phenological_stage
    stage_hin = STAGE_HINDI.get(phenological_stage, phenological_stage)
    
    advisory_text = ADVISORY_TEMPLATES["english"][alert_level].format(
        deficit=water_deficit_mm, stage=stage_eng
    )
    advisory_hindi = ADVISORY_TEMPLATES["hindi"][alert_level].format(
        deficit=water_deficit_mm, stage=stage_hin
    )

    # 5. Return complete advisory dictionary
    return {
        "sentinel1_vv": sentinel1_vv,
        "sentinel1_vh": sentinel1_vh,
        "ndvi": ndvi,
        "ndwi": ndwi,
        "liss3_band3": liss3_band3,
        "liss3_band4": liss3_band4,
        "soil_moisture_pct": soil_moisture_pct,
        "water_deficit_mm": water_deficit_mm,
        "crop_type_detected": crop_type_detected,
        "phenological_stage": phenological_stage,
        "alert_level": alert_level,
        "advisory_text": advisory_text,
        "advisory_hindi": advisory_hindi,
        "sms_sent": False
    }
