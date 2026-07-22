class CropClassifier:
    """
    Classifies crop type from multispectral indices.
    Uses a simple rule-based system (no ML training needed — explainable).
    """
    
    def classify(self, ndvi: float, ndwi: float, vv_db: float, vh_db: float) -> str:
        """
        Rule-based crop classification:
        
        Rice:      ndwi > 0.1 AND vv_db > -12
        Sugarcane: ndvi > 0.7 AND vh_db > -14
        Cotton:    ndvi 0.4-0.65 AND ndwi < -0.1
        Wheat:     ndvi 0.4-0.7 AND vv_db < -15
        Soybean:   ndvi 0.35-0.6 AND ndwi -0.2 to 0  
        Maize:     ndvi > 0.5 AND vh_db < -16
        Default:   "wheat"
        """
        if ndwi > 0.1 and vv_db > -12.0:
            return "rice"
        elif ndvi > 0.7 and vh_db > -14.0:
            return "sugarcane"
        elif 0.4 <= ndvi <= 0.65 and ndwi < -0.1:
            return "cotton"
        elif 0.4 <= ndvi <= 0.7 and vv_db < -15.0:
            return "wheat"
        elif 0.35 <= ndvi <= 0.6 and -0.2 <= ndwi <= 0.0:
            return "soybean"
        elif ndvi > 0.5 and vh_db < -16.0:
            return "maize"
        else:
            return "wheat"
            
    def confidence(self, ndvi: float, ndwi: float) -> float:
        """Returns mock confidence score 0.0–1.0 (for dashboard display)"""
        return 0.85
