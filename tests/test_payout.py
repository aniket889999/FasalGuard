from pipeline.change_detect import ChangeDetector
from pipeline.payout_engine import PayoutEngine, run_full_pipeline

def test_trigger_fires():
    d = ChangeDetector(loss_threshold=0.30)
    result = d.analyze(0.72, 0.31, 2.0)
    assert result["triggered"] == True
    assert result["severity"] == "moderate"

def test_trigger_suppressed():
    d = ChangeDetector(loss_threshold=0.30)
    result = d.analyze(0.70, 0.62, 2.0)
    assert result["triggered"] == False
    assert result["severity"] == "minor"

def test_no_damage():
    d = ChangeDetector(loss_threshold=0.30)
    result = d.analyze(0.70, 0.69, 1.0)
    assert result["severity"] == "none"
    assert result["triggered"] == False

def test_severe_loss():
    d = ChangeDetector(loss_threshold=0.30)
    result = d.analyze(0.72, 0.10, 1.0)
    assert result["severity"] == "severe"

def test_payout_calculation():
    e = PayoutEngine(sum_insured_per_ha=50000.0)
    result = e.calculate(loss_pct=0.50, area_ha=2.0, triggered=True)
    assert result["amount_inr"] == 50000.0

def test_payout_zero_when_not_triggered():
    e = PayoutEngine(sum_insured_per_ha=50000.0)
    result = e.calculate(loss_pct=0.20, area_ha=2.0, triggered=False)
    assert result["amount_inr"] == 0.0

def test_full_pipeline_mock():
    polygon = {"type": "Polygon", "coordinates": [[[73.8, 18.5],[73.9, 18.5],[73.9, 18.6],[73.8, 18.6],[73.8, 18.5]]]}
    result = run_full_pipeline(polygon, area_ha=2.0, season_start="2023-06-01", damage_date="2023-08-15", season_end="2023-11-01")
    assert "amount_inr" in result
    assert "triggered" in result
    assert "verdict" in result
