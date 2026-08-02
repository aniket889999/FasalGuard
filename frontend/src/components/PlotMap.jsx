import React, { useRef, useEffect, useState, useMemo } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { motion, AnimatePresence } from 'framer-motion';
import { severityColor, formatINR, formatDate } from '../utils';
import { 
  Layers, Search, X, Crosshair, Filter,
  MapPin, Eye, AlertTriangle, ChevronRight,
  Leaf, Info
} from './Icon';

export default function PlotMap({ plots = [], assessments = [], selectedPlot, onSelectPlot, mode = 'embedded' }) {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const layersRef = useRef([]);
  const tileLayerRef = useRef(null);
  
  const isStandalone = mode === 'standalone';

  const [basemap, setBasemap] = useState('satellite');
  const [activeLayers, setActiveLayers] = useState(['severity']);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [filterDistrict, setFilterDistrict] = useState('All');
  const [filterCrop, setFilterCrop] = useState('All');
  const [filterRisk, setFilterRisk] = useState('All');

  const districts = ['All', ...new Set(plots.map(p => p.district).filter(Boolean))];
  const crops = ['All', ...new Set(plots.map(p => p.crop_type).filter(Boolean))];

  const filteredPlots = useMemo(() => {
    return plots.filter(plot => {
      if (filterDistrict !== 'All' && plot.district !== filterDistrict) return false;
      if (filterCrop !== 'All' && plot.crop_type !== filterCrop) return false;
      
      const q = searchQuery.toLowerCase();
      if (q && !plot.farmer_name?.toLowerCase().includes(q) && !plot.id?.toLowerCase().includes(q) && !plot.district?.toLowerCase().includes(q)) {
        return false;
      }
      
      const assessment = assessments?.find(a => a.plot_id === plot.id);
      if (filterRisk !== 'All') {
        const loss = assessment?.loss_pct || 0;
        if (filterRisk === 'High' && loss <= 0.5) return false;
        if (filterRisk === 'Medium' && (loss <= 0.2 || loss > 0.5)) return false;
        if (filterRisk === 'Low' && loss > 0.2) return false;
      }
      return true;
    });
  }, [plots, assessments, filterDistrict, filterCrop, filterRisk, searchQuery]);

  // Statistics for summary bar
  const stats = useMemo(() => {
    let highRisk = 0;
    let completed = 0;
    let payoutExposure = 0;
    let totalNdvi = 0;
    let ndviCount = 0;

    filteredPlots.forEach(plot => {
      const assessment = assessments?.find(a => a.plot_id === plot.id);
      if (assessment) {
        if (assessment.loss_pct > 0.5) highRisk++;
        if (assessment.status === 'COMPLETED') completed++;
        if (assessment.payout?.amount_inr) payoutExposure += assessment.payout.amount_inr;
        if (assessment.ndvi_after) {
          totalNdvi += assessment.ndvi_after;
          ndviCount++;
        }
      }
    });

    return {
      total: filteredPlots.length,
      highRisk,
      completed,
      avgNdvi: ndviCount > 0 ? (totalNdvi / ndviCount).toFixed(3) : 'N/A',
      exposure: formatINR(payoutExposure)
    };
  }, [filteredPlots, assessments]);

  // Init map
  useEffect(() => {
    if (mapInstance.current) return;
    if (!mapRef.current) return;

    mapInstance.current = L.map(mapRef.current, {
      center: [20.5937, 78.9629],
      zoom: 5,
      zoomControl: false,
      attributionControl: false
    });
    L.control.zoom({ position: 'bottomright' }).addTo(mapInstance.current);
    L.control.attribution({ position: 'bottomright' }).addTo(mapInstance.current);

    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
      }
    };
  }, []);

  // Update Basemap
  useEffect(() => {
    if (!mapInstance.current) return;
    if (tileLayerRef.current) tileLayerRef.current.remove();

    let url = 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';
    let attr = 'CARTO';

    if (basemap === 'satellite') {
      url = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
      attr = 'Esri';
    } else if (basemap === 'street') {
      url = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
      attr = 'OSM';
    }

    tileLayerRef.current = L.tileLayer(url, { attribution: attr }).addTo(mapInstance.current);
  }, [basemap]);

  // Handle fly-to on selection
  useEffect(() => {
    if (!mapInstance.current || !selectedPlot || !selectedPlot.boundary) return;
    try {
      let geoData = selectedPlot.boundary;
      if (typeof geoData === 'string') {
        try { geoData = JSON.parse(geoData); } catch(e) {}
      }
      const tempLayer = L.geoJSON(geoData);
      const bounds = tempLayer.getBounds();
      if (bounds.isValid()) {
        mapInstance.current.flyToBounds(bounds, { padding: [50, 50], maxZoom: 15, duration: 1 });
      }
    } catch (e) {
      console.warn("Invalid bounds for plot", selectedPlot.id, e);
    }
  }, [selectedPlot]);

  // Re-draw polygons on filter/layer change
  useEffect(() => {
    if (!mapInstance.current) return;

    // Clear old layers
    layersRef.current.forEach(layer => layer.remove());
    layersRef.current = [];

    if (filteredPlots.length === 0) return;

    filteredPlots.forEach(plot => {
      if (!plot.boundary) return;
      const assessment = assessments?.find(a => a.plot_id === plot.id);
      const lossPct = assessment?.loss_pct ?? null;
      const isSelected = selectedPlot?.id === plot.id;

      let color = '#10b981'; // Green
      if (activeLayers.includes('severity')) {
        color = lossPct !== null ? severityColor(lossPct) : '#9ca3af';
      }

      const style = {
        color: isSelected ? '#3b82f6' : color, // Blue if selected
        fillColor: color,
        fillOpacity: isSelected ? 0.6 : 0.3,
        weight: isSelected ? 3 : 1.5,
        dashArray: isSelected ? '4,4' : ''
      };

      try {
        let geoData = plot.boundary;
        if (typeof geoData === 'string') {
          try { geoData = JSON.parse(geoData); } catch(e) {}
        }
        
        if (!geoData) return;

        const layer = L.geoJSON(geoData, {
          style,
          pointToLayer: (feature, latlng) => {
            return L.circleMarker(latlng, { radius: 8, ...style });
          },
          onEachFeature: (feature, layer) => {
            layer.bindTooltip(`
              <div class="font-sans text-sm">
                <div class="font-bold text-gray-900">${plot.farmer_name || plot.id}</div>
                <div class="text-xs text-gray-500">${plot.district} • ${plot.crop_type} • ${plot.area_ha.toFixed(1)}ha</div>
                ${lossPct !== null ? `<div class="text-xs font-bold mt-1" style="color: ${color}">Loss: ${(lossPct*100).toFixed(1)}%</div>` : ''}
              </div>
            `, { className: 'bg-white border border-gray-200 shadow-lg rounded-md px-3 py-2', sticky: true });
          }
        })
        .on('click', () => {
          if (onSelectPlot) onSelectPlot(plot);
        })
        .on('mouseover', (e) => {
          if (selectedPlot?.id !== plot.id) {
            e.target.setStyle({ fillOpacity: 0.5, weight: 2 });
          }
        })
        .on('mouseout', (e) => {
          if (selectedPlot?.id !== plot.id) {
            e.target.setStyle(style);
          }
        });

        layer.addTo(mapInstance.current);
        layersRef.current.push(layer);
      } catch (e) {
        console.warn("Invalid geometry for plot", plot.id, e);
      }
    });
  }, [filteredPlots, assessments, activeLayers, selectedPlot, onSelectPlot]);

  // Fit bounds to filtered plots
  const handleFitBounds = () => {
    if (!mapInstance.current || layersRef.current.length === 0) return;
    try {
      const group = L.featureGroup(layersRef.current);
      if (group.getLayers().length > 0) {
        const bounds = group.getBounds();
        if (bounds.isValid()) {
          mapInstance.current.fitBounds(bounds, { padding: [50, 50] });
        }
      }
    } catch (e) {
      console.warn("Error fitting bounds", e);
    }
  };

  const toggleLayer = (l) => setActiveLayers(prev => prev.includes(l) ? prev.filter(x => x !== l) : [...prev, l]);

  const clearFilters = () => {
    setFilterDistrict('All');
    setFilterCrop('All');
    setFilterRisk('All');
    setSearchQuery('');
  };

  const renderMapOverlayControls = () => (
    <div className="absolute top-4 right-4 z-[1000] flex flex-col gap-2">
      {/* Basemap Switcher */}
      <div className="bg-white/90 backdrop-blur shadow-md rounded-lg p-1 flex border border-gray-200">
        <button onClick={() => setBasemap('satellite')} className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors ${basemap === 'satellite' ? 'bg-[var(--primary)] text-white' : 'text-gray-600 hover:bg-gray-100'}`}>Satellite</button>
        <button onClick={() => setBasemap('street')} className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors ${basemap === 'street' ? 'bg-[var(--primary)] text-white' : 'text-gray-600 hover:bg-gray-100'}`}>Street</button>
        <button onClick={() => setBasemap('light')} className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors ${basemap === 'light' ? 'bg-[var(--primary)] text-white' : 'text-gray-600 hover:bg-gray-100'}`}>Light</button>
      </div>

      <button onClick={handleFitBounds} className="bg-white/90 backdrop-blur border border-gray-200 p-2.5 rounded-lg text-gray-700 hover:text-[var(--primary)] shadow-md transition-colors self-end" title="Fit to all plots">
        <Crosshair size={18} />
      </button>
    </div>
  );

  if (!isStandalone) {
    return (
      <div className="relative w-full h-full bg-gray-100 group/map">
        <div ref={mapRef} className="w-full h-full z-0" />
        {renderMapOverlayControls()}
      </div>
    );
  }

  // Standalone Layout
  return (
    <div className="flex h-full w-full bg-white relative overflow-hidden">
      
      {/* LEFT PANEL */}
      <div className="w-72 bg-gray-50 border-r border-gray-200 flex flex-col flex-shrink-0 z-10 shadow-[2px_0_15px_rgba(0,0,0,0.03)] overflow-y-auto custom-scrollbar">
        <div className="p-4 border-b border-gray-200 bg-white sticky top-0 z-20">
          <h2 className="text-sm font-extrabold text-gray-900 flex items-center gap-2 mb-3">
            <Filter size={16} className="text-[var(--primary)]" />
            Intelligence Filters
          </h2>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search plots..." 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-gray-100 border-transparent rounded-lg focus:bg-white focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)] outline-none transition-all"
            />
          </div>
        </div>

        <div className="p-4 space-y-5">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-500 uppercase">District</label>
            <select value={filterDistrict} onChange={e => setFilterDistrict(e.target.value)} className="w-full p-2 text-sm bg-white border border-gray-200 rounded-lg outline-none focus:border-[var(--primary)]">
              {districts.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-500 uppercase">Crop Type</label>
            <select value={filterCrop} onChange={e => setFilterCrop(e.target.value)} className="w-full p-2 text-sm bg-white border border-gray-200 rounded-lg outline-none focus:border-[var(--primary)]">
              {crops.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-500 uppercase">Risk Level</label>
            <select value={filterRisk} onChange={e => setFilterRisk(e.target.value)} className="w-full p-2 text-sm bg-white border border-gray-200 rounded-lg outline-none focus:border-[var(--primary)]">
              <option value="All">All Risks</option>
              <option value="High">High Risk (&gt;50% Loss)</option>
              <option value="Medium">Medium Risk (20-50% Loss)</option>
              <option value="Low">Low Risk (&lt;20% Loss)</option>
            </select>
          </div>

          <button onClick={clearFilters} className="w-full py-2 text-xs font-bold text-gray-500 hover:text-[var(--primary)] bg-gray-200 hover:bg-emerald-50 rounded-lg transition-colors">
            Clear Filters
          </button>
        </div>

        <div className="p-4 border-t border-gray-200 space-y-4">
          <h3 className="text-xs font-bold text-gray-500 uppercase flex items-center gap-2">
            <Layers size={14} /> Map Layers
          </h3>
          <label className="flex items-center justify-between cursor-pointer group">
            <div className="flex items-center gap-2 text-sm text-gray-700 font-medium group-hover:text-gray-900">
              <AlertTriangle size={14} className="text-orange-500" /> Loss Severity
            </div>
            <input type="checkbox" checked={activeLayers.includes('severity')} onChange={() => toggleLayer('severity')} className="rounded border-gray-300 text-[var(--primary)] focus:ring-[var(--primary)]" />
          </label>
        </div>
      </div>

      {/* CENTER MAP */}
      <div className="flex-1 relative bg-gray-100 flex flex-col">
        {/* SUMMARY BAR */}
        <div className="h-14 bg-white border-b border-gray-200 shrink-0 flex items-center px-4 justify-between shadow-sm z-10 overflow-x-auto">
          <div className="flex items-center gap-6 whitespace-nowrap">
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Visible Plots</span>
              <span className="text-sm font-bold text-gray-800">{stats.total}</span>
            </div>
            <div className="w-px h-8 bg-gray-200"></div>
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">High Risk</span>
              <span className="text-sm font-bold text-danger flex items-center gap-1">
                {stats.highRisk} {stats.highRisk > 0 && <AlertTriangle size={12} />}
              </span>
            </div>
            <div className="w-px h-8 bg-gray-200"></div>
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Avg NDVI</span>
              <span className="text-sm font-bold text-gray-800">{stats.avgNdvi}</span>
            </div>
            <div className="w-px h-8 bg-gray-200"></div>
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Total Exposure</span>
              <span className="text-sm font-bold text-gray-800">{stats.exposure}</span>
            </div>
          </div>
        </div>

        {/* MAP */}
        <div className="flex-1 relative">
          <div ref={mapRef} className="w-full h-full z-0" />
          {renderMapOverlayControls()}
          
          {plots.length === 0 && (
            <div className="absolute inset-0 z-[500] bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center">
              <div className="w-10 h-10 border-4 border-[var(--primary)] border-t-transparent rounded-full animate-spin mb-4"></div>
              <div className="text-sm font-bold text-gray-600">Loading Intelligence Data...</div>
            </div>
          )}

          {plots.length > 0 && filteredPlots.length === 0 && (
            <div className="absolute inset-0 z-[500] bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center">
              <div className="text-gray-400 mb-2"><Search size={32} /></div>
              <div className="text-sm font-bold text-gray-800 mb-1">No plots found</div>
              <div className="text-xs text-gray-500 mb-4">Try adjusting your filters or search query.</div>
              <button onClick={clearFilters} className="px-4 py-2 bg-[var(--primary)] text-white text-xs font-bold rounded-lg shadow hover:bg-emerald-600 transition-colors">
                Clear Filters
              </button>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT DRAWER */}
      <AnimatePresence>
        {isStandalone && selectedPlot && (
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="absolute top-0 right-0 h-full w-80 bg-white border-l border-gray-200 shadow-2xl z-[2000] flex flex-col"
          >
            <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <MapPin size={16} className="text-[var(--primary)]" />
                Plot Intelligence
              </h3>
              <button onClick={() => onSelectPlot(null)} className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded-full transition-colors">
                <X size={16} />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-5 space-y-6 custom-scrollbar">
              <div>
                <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Plot Owner</div>
                <div className="text-lg font-extrabold text-gray-900 leading-tight">{selectedPlot.farmer_name}</div>
                <div className="text-sm text-gray-500 font-medium">{selectedPlot.id}</div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-gray-50 border border-gray-100 p-3 rounded-xl">
                  <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">District</div>
                  <div className="text-sm font-bold text-gray-800 mt-0.5">{selectedPlot.district}</div>
                </div>
                <div className="bg-gray-50 border border-gray-100 p-3 rounded-xl">
                  <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Crop</div>
                  <div className="text-sm font-bold text-gray-800 mt-0.5">{selectedPlot.crop_type}</div>
                </div>
                <div className="bg-gray-50 border border-gray-100 p-3 rounded-xl">
                  <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Area</div>
                  <div className="text-sm font-bold text-gray-800 mt-0.5">{selectedPlot.area_ha.toFixed(2)} ha</div>
                </div>
                <div className="bg-gray-50 border border-gray-100 p-3 rounded-xl">
                  <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Season</div>
                  <div className="text-sm font-bold text-gray-800 mt-0.5">{selectedPlot.season || 'Kharif'}</div>
                </div>
              </div>

              {(() => {
                const assessment = assessments?.find(a => a.plot_id === selectedPlot.id);
                if (!assessment) {
                  return (
                    <div className="bg-gray-50 border border-gray-200 border-dashed p-4 rounded-xl text-center">
                      <div className="text-gray-400 mb-2 flex justify-center"><Info size={24} /></div>
                      <div className="text-xs text-gray-500 font-medium">No assessment data available.</div>
                    </div>
                  );
                }

                const lossPct = assessment.loss_pct * 100;
                const color = severityColor(assessment.loss_pct);

                return (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl border" style={{ backgroundColor: `${color}0A`, borderColor: `${color}20` }}>
                      <div className="flex justify-between items-center mb-3">
                        <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Estimated Loss</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ backgroundColor: `${color}15`, color }}>
                          {assessment.confidence_level?.replace('_', ' ')}
                        </span>
                      </div>
                      
                      <div className="flex items-end justify-between mb-2">
                        <span className="text-3xl font-extrabold tracking-tight" style={{ color }}>
                          {lossPct.toFixed(1)}%
                        </span>
                        {assessment.triggered && (
                          <div className="text-right">
                            <div className="text-[10px] text-gray-400 font-bold uppercase">Estimated Payout</div>
                            <div className="text-sm font-bold text-gray-900">{formatINR(assessment.payout?.amount_inr)}</div>
                          </div>
                        )}
                      </div>
                      <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${lossPct}%`, backgroundColor: color }} />
                      </div>
                    </div>

                    <div className="border border-gray-100 rounded-xl p-4 bg-white shadow-sm space-y-4">
                      <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Leaf size={12} className="text-emerald-500" /> Satellite Intelligence
                      </h4>
                      <div className="grid grid-cols-2 gap-4 relative">
                        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-gray-300">
                          <ChevronRight size={16} />
                        </div>
                        <div>
                          <div className="text-[10px] text-gray-400 font-bold uppercase mb-1">Baseline NDVI</div>
                          <div className="text-lg font-bold text-gray-700">{assessment.ndvi_before.toFixed(3)}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-[10px] text-gray-400 font-bold uppercase mb-1">Current NDVI</div>
                          <div className="text-lg font-bold" style={{ color }}>{assessment.ndvi_after.toFixed(3)}</div>
                        </div>
                      </div>
                      {assessment.last_observation && (
                        <div className="text-[10px] text-gray-400 text-center border-t border-gray-50 pt-2">
                          Last observation: {formatDate(assessment.last_observation)}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              <button 
                onClick={() => alert("Full Report generation is currently unsupported by the backend.")}
                className="w-full py-2.5 bg-white border border-gray-200 shadow-sm rounded-xl text-sm font-bold text-gray-600 hover:text-[var(--primary)] hover:border-[var(--primary)] hover:bg-emerald-50 transition-all flex items-center justify-center gap-2"
              >
                <Eye size={16} /> View Full Report
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
