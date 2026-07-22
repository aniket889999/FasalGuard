import numpy as np

def compute_ndvi(nir: np.ndarray, red: np.ndarray) -> np.ndarray:
    """
    Computes the Normalized Difference Vegetation Index (NDVI) from NIR and Red arrays.
    
    Formula: (nir - red) / (nir + red + 1e-8)
    Clips output to [-1.0, 1.0]
    
    Args:
        nir (np.ndarray): Near-infrared reflectance array.
        red (np.ndarray): Red reflectance array.
        
    Returns:
        np.ndarray: Bounded NDVI array.
    """
    nir_f = nir.astype(float)
    red_f = red.astype(float)
    
    ndvi = (nir_f - red_f) / (nir_f + red_f + 1e-8)
    return np.clip(ndvi, -1.0, 1.0)


def mean_ndvi(ndvi_array: np.ndarray) -> float:
    """
    Calculates the mean of an NDVI array, skipping any NaN values.
    Returns 0.0 if all values are NaN.
    
    Args:
        ndvi_array (np.ndarray): NDVI array containing numeric values and potential NaNs.
        
    Returns:
        float: Averaged NDVI index value.
    """
    if np.all(np.isnan(ndvi_array)):
        return 0.0
    return float(np.nanmean(ndvi_array))


def ndvi_to_loss_pct(ndvi_before: float, ndvi_after: float) -> float:
    """
    Calculates relative crop loss percentage as a fraction between [0.0, 1.0].
    Returns 0.0 if baseline before value is non-positive.
    
    Args:
        ndvi_before (float): Baseline NDVI index before event.
        ndvi_after (float): Event NDVI index after event.
        
    Returns:
        float: Normalized loss percentage.
    """
    if ndvi_before <= 0.0:
        return 0.0
    loss = (ndvi_before - ndvi_after) / ndvi_before
    return float(np.clip(loss, 0.0, 1.0))


def describe_ndvi(ndvi: float) -> str:
    """
    Provides a human-readable categorization of a given NDVI value.
    
    Thresholds:
      - ndvi < 0.2  -> "Bare/Dead"
      - 0.2 <= ndvi <= 0.4 -> "Sparse"
      - 0.4 < ndvi <= 0.6  -> "Moderate"
      - ndvi > 0.6  -> "Healthy"
      
    Args:
        ndvi (float): Numeric NDVI index value.
        
    Returns:
        str: Qualitative vegetative density description.
    """
    if ndvi < 0.2:
        return "Bare/Dead"
    elif ndvi <= 0.4:
        return "Sparse"
    elif ndvi <= 0.6:
        return "Moderate"
    else:
        return "Healthy"
