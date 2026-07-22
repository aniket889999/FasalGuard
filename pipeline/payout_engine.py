from pipeline.change_detect import ChangeDetector
from pipeline.gee_client import get_gee_client
from fasal_guard.config import settings

class PayoutEngine:
    def __init__(self, sum_insured_per_ha: float = None):
        if sum_insured_per_ha is None:
            self.sum_insured_per_ha = settings.SUM_INSURED_PER_HA
        else:
            self.sum_insured_per_ha = sum_insured_per_ha

    def calculate(self, loss_pct: float, area_ha: float, triggered: bool) -> dict:
        if not triggered:
            return {
                "amount_inr": 0.0,
                "reason": "Loss below threshold — no payout triggered"
            }
            
        amount = round(loss_pct * area_ha * self.sum_insured_per_ha, 2)
        reason = f"{loss_pct*100:.1f}% loss × {area_ha} ha × ₹{self.sum_insured_per_ha:,.0f}/ha"
        
        return {
            "amount_inr": amount,
            "reason": reason
        }


def run_full_pipeline(
    geojson_polygon: dict,
    area_ha: float,
    season_start: str,
    damage_date: str,
    season_end: str,
    loss_threshold: float = None,
) -> dict:
    """
    Executes the entire FasalGuard crop intelligence pipeline sequentially.
    """
    if loss_threshold is None:
        loss_threshold = settings.LOSS_THRESHOLD
        
    client = get_gee_client()
    ndvi_data = client.get_before_after_ndvi(geojson_polygon, season_start, damage_date, season_end)
    
    detector = ChangeDetector(loss_threshold)
    analysis = detector.analyze(ndvi_data["ndvi_before"], ndvi_data["ndvi_after"], area_ha)
    
    engine = PayoutEngine()
    payout = engine.calculate(analysis["loss_pct"], area_ha, analysis["triggered"])
    
    # Merge telemetry outputs, detection stats, and claim payouts
    merged = {
        **ndvi_data,
        **analysis,
        **payout,
        "area_ha": area_ha
    }
    return merged
