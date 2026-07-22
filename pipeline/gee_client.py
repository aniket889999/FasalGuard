import os
import logging

logger = logging.getLogger(__name__)

try:
    import ee
except ImportError:
    ee = None


class GEEClient:
    def __init__(self, service_account: str, key_file: str):
        if ee is None:
            raise ImportError("Google Earth Engine API package 'ee' is not installed.")
            
        if os.path.exists(key_file):
            with open(key_file, 'r') as f:
                key_data = f.read()
        else:
            key_data = key_file
            
        credentials = ee.ServiceAccountCredentials(
            email=service_account,
            key_data=key_data
        )
        ee.Initialize(credentials=credentials)

    def get_ndvi_for_plot(self, geojson_polygon: dict, date_start: str, date_end: str) -> float:
        # Extract coordinates array from GeoJSON Polygon structure
        if "coordinates" in geojson_polygon:
            coords = geojson_polygon["coordinates"]
        elif "geometry" in geojson_polygon and "coordinates" in geojson_polygon["geometry"]:
            coords = geojson_polygon["geometry"]["coordinates"]
        else:
            coords = geojson_polygon
            
        # 1. Convert GeoJSON polygon dict to ee.Geometry.Polygon
        geometry = ee.Geometry.Polygon(coords)
        
        # 2. Filter ImageCollection by geometry and date range
        collection = ee.ImageCollection("COPERNICUS/S2_SR_HARMONIZED").filterBounds(geometry).filterDate(date_start, date_end)
        
        # 3. Filter cloud cover: ee.Filter.lt("CLOUDY_PIXEL_PERCENTAGE", 20)
        collection = collection.filter(ee.Filter.lt("CLOUDY_PIXEL_PERCENTAGE", 20))
        
        # 4. Take median composite
        median_image = collection.median()
        
        # 5. Compute NDVI: image.normalizedDifference(["B8", "B4"]).rename("NDVI")
        ndvi_image = median_image.normalizedDifference(["B8", "B4"]).rename("NDVI")
        
        # 6. reduceRegion (spatially average spatial indices)
        result = ndvi_image.reduceRegion(
            reducer=ee.Reducer.mean(),
            geometry=geometry,
            scale=10,
            maxPixels=1e9
        )
        
        # 7. Extract float from result dict — raise ValueError if None
        ndvi_dict = result.getInfo()
        val = ndvi_dict.get("NDVI")
        if val is None:
            raise ValueError("No cloud-free images found")
            
        return float(val)

    def get_before_after_ndvi(self, geojson_polygon: dict, season_start: str, damage_date: str, season_end: str) -> dict:
        ndvi_before = self.get_ndvi_for_plot(geojson_polygon, season_start, damage_date)
        ndvi_after = self.get_ndvi_for_plot(geojson_polygon, damage_date, season_end)
        return {
            "ndvi_before": ndvi_before,
            "ndvi_after": ndvi_after,
            "date_before": season_start,
            "date_after": season_end
        }


class MockGEEClient:
    def __init__(self, *args, **kwargs):
        pass

    def get_ndvi_for_plot(self, geojson_polygon: dict, date_start: str, date_end: str) -> float:
        print("MockGEEClient active — using simulated NDVI values")
        
        # returns 0.72 if called for "before" window, 0.31 for "after" window
        try:
            from datetime import datetime
            start = datetime.strptime(date_start, "%Y-%m-%d")
            end = datetime.strptime(date_end, "%Y-%m-%d")
            # If end date month is May (5) or earlier, assume it's the "before" window
            if end.month <= 5:
                return 0.72
            else:
                return 0.31
        except Exception:
            # Fallback string comparison
            if "before" in date_start or "pre" in date_start:
                return 0.72
            return 0.31

    def get_before_after_ndvi(self, geojson_polygon: dict, season_start: str, damage_date: str, season_end: str) -> dict:
        print("MockGEEClient active — using simulated NDVI values")
        return {
            "ndvi_before": 0.72,
            "ndvi_after": 0.31,
            "date_before": season_start,
            "date_after": season_end
        }


def get_gee_client():
    from fasal_guard.config import settings
    if settings.GEE_SERVICE_ACCOUNT and settings.GEE_KEY_FILE:
        return GEEClient(settings.GEE_SERVICE_ACCOUNT, settings.GEE_KEY_FILE)
    return MockGEEClient()
