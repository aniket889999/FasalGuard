import numpy as np
from pipeline.ndvi import compute_ndvi, mean_ndvi, ndvi_to_loss_pct, describe_ndvi

def test_compute_ndvi():
    # Standard healthy case
    nir = np.array([0.4, 0.6])
    red = np.array([0.1, 0.2])
    result = compute_ndvi(nir, red)
    np.testing.assert_allclose(result, [0.6, 0.5], rtol=1e-5)
    
    # Zero addition division prevention
    nir_zero = np.array([0.0, 0.0])
    red_zero = np.array([0.0, 0.0])
    result_zero = compute_ndvi(nir_zero, red_zero)
    np.testing.assert_allclose(result_zero, [0.0, 0.0])
    
    # Bounds check clipping to [-1.0, 1.0]
    nir_clip = np.array([5.0, -0.5])
    red_clip = np.array([0.1, 0.1])
    result_clip = compute_ndvi(nir_clip, red_clip)
    assert np.all(result_clip >= -1.0)
    assert np.all(result_clip <= 1.0)


def test_mean_ndvi():
    # Regular values with mixed NaN
    ndvi = np.array([0.5, 0.6, np.nan])
    assert mean_ndvi(ndvi) == 0.55
    
    # All NaN handling
    ndvi_all_nan = np.array([np.nan, np.nan])
    assert mean_ndvi(ndvi_all_nan) == 0.0


def test_ndvi_to_loss_pct():
    # Normal relative drop computation
    # (0.5 - 0.3) / 0.5 = 0.2 / 0.5 = 0.4
    assert ndvi_to_loss_pct(0.5, 0.3) == 0.4
    
    # Non-positive before values
    assert ndvi_to_loss_pct(-0.1, 0.3) == 0.0
    assert ndvi_to_loss_pct(0.0, 0.3) == 0.0
    
    # Output clipping constraints [0.0, 1.0]
    # (0.5 - (-0.2)) / 0.5 = 0.7 / 0.5 = 1.4 -> clips to 1.0
    assert ndvi_to_loss_pct(0.5, -0.2) == 1.0
    # Gain in NDVI (negative loss) -> clips to 0.0
    assert ndvi_to_loss_pct(0.4, 0.5) == 0.0


def test_describe_ndvi():
    # Boundary qualitative mapping tests
    assert describe_ndvi(0.1) == "Bare/Dead"
    assert describe_ndvi(0.3) == "Sparse"
    assert describe_ndvi(0.5) == "Moderate"
    assert describe_ndvi(0.7) == "Healthy"
