from pipeline.advisory_engine import run_irrigation_advisory
from pipeline.crop_classifier import CropClassifier

def test_full_advisory_runs():
    polygon = {"type":"Polygon","coordinates":[[[78.2,20.5],[78.3,20.5],[78.3,20.6],[78.2,20.6],[78.2,20.5]]]}
    result = run_irrigation_advisory(polygon, crop_type="cotton", area_ha=2.5)
    assert "alert_level" in result
    assert "advisory_text" in result
    assert "advisory_hindi" in result
    assert "soil_moisture_pct" in result
    assert result["alert_level"] in ("none","low","medium","high","critical")

def test_crop_classifier_rice():
    clf = CropClassifier()
    result = clf.classify(ndvi=0.6, ndwi=0.15, vv_db=-10.0, vh_db=-13.0)
    assert result == "rice"

def test_crop_classifier_default():
    clf = CropClassifier()
    result = clf.classify(ndvi=0.45, ndwi=-0.05, vv_db=-18.0, vh_db=-24.0)
    assert isinstance(result, str)
