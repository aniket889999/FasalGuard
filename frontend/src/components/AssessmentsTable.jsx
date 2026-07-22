import React, { useState, useMemo } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
} from '@tanstack/react-table';
import {
  ChevronRight, ChevronDown, ChevronUp, ChevronsUpDown, Download, 
  Filter, CheckCircle, XCircle, Info, Search, Zap, Shield, FileText, Settings, Columns, Satellite
} from './Icon';
import { severityColor, formatINR, formatDate, cropLabel } from '../utils';

export default function AssessmentsTable({ plots = [], assessments = [] }) {
  const [sorting, setSorting] = useState([]);
  const [expandedRows, setExpandedRows] = useState({});
  const [rowSelection, setRowSelection] = useState({});
  
  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('all');
  const [selectedCrop, setSelectedCrop] = useState('all');

  const toggleRowExpanded = (id) => {
    setExpandedRows(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const data = useMemo(() => {
    return assessments.map(a => {
      const plot = plots.find(p => p.id === a.plot_id) || {};
      return {
        id: a.id,
        plot_id: a.plot_id,
        farmer_name: plot.farmer_name || 'Unknown',
        district: plot.district || 'Unknown',
        crop_type: plot.crop_type || 'Unknown',
        area_ha: plot.area_ha || 0,
        loss_pct: a.loss_pct ?? 0,
        confidence_score: a.confidence_score ?? null,
        confidence_level: a.confidence_level ?? 'unavailable',
        confidence_factors: a.confidence_factors ?? [],
        confidence_sources: a.confidence_sources ?? {},
        triggered: a.triggered ?? false,
        payout_amount: a.payout?.amount_inr ?? 0,
        payout_status: a.payout?.status ?? 'none',
        ndvi_before: a.ndvi_before,
        ndvi_after: a.ndvi_after,
        ndvi_delta: a.ndvi_delta,
        assessment_date: a.assessed_at || a.created_at || a.satellite_date_after
      };
    });
  }, [assessments, plots]);

  const uniqueDistricts = useMemo(() => Array.from(new Set(plots.map(p => p.district).filter(Boolean))).sort(), [plots]);
  const uniqueCrops = useMemo(() => Array.from(new Set(plots.map(p => p.crop_type).filter(Boolean))).sort(), [plots]);

  const filteredData = useMemo(() => {
    return data.filter(row => {
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        if (!row.farmer_name.toLowerCase().includes(query) && !row.district.toLowerCase().includes(query)) return false;
      }
      if (selectedDistrict !== 'all' && row.district !== selectedDistrict) return false;
      if (selectedCrop !== 'all' && row.crop_type.toLowerCase() !== selectedCrop.toLowerCase()) return false;
      return true;
    });
  }, [data, searchQuery, selectedDistrict, selectedCrop]);

  const columns = useMemo(() => [
    {
      id: 'select',
      header: ({ table }) => (
        <input
          type="checkbox"
          checked={table.getIsAllPageRowsSelected()}
          onChange={table.getToggleAllPageRowsSelectedHandler()}
          className="rounded border-[var(--border)] text-[var(--primary)] focus:ring-[var(--primary)] bg-[var(--bg-card)] cursor-pointer w-4 h-4"
        />
      ),
      cell: ({ row }) => (
        <input
          type="checkbox"
          checked={row.getIsSelected()}
          onChange={row.getToggleSelectedHandler()}
          className="rounded border-[var(--border)] text-[var(--primary)] focus:ring-[var(--primary)] bg-[var(--bg-card)] cursor-pointer w-4 h-4"
        />
      ),
      enableSorting: false,
    },
    {
      id: 'expander',
      header: () => null,
      cell: ({ row }) => (
        <button
          onClick={() => toggleRowExpanded(row.original.id)}
          className="text-gray-400 hover:text-[var(--primary)] transition-colors p-1"
        >
          {expandedRows[row.original.id] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </button>
      ),
      enableSorting: false,
    },
    {
      accessorKey: 'farmer_name',
      header: 'Farmer',
      cell: ({ row }) => <span className="font-bold text-[var(--text-primary)]">{row.original.farmer_name}</span>,
    },
    {
      accessorKey: 'district',
      header: 'District',
      cell: ({ row }) => <span className="text-[var(--text-secondary)] font-medium">{row.original.district}</span>,
    },
    {
      accessorKey: 'crop_type',
      header: 'Crop',
      cell: ({ row }) => (
        <span className="px-2.5 py-1 bg-[var(--bg-subtle)] text-[var(--text-secondary)] rounded-md text-[10px] font-bold uppercase tracking-wider border border-[var(--border)]">
          {cropLabel(row.original.crop_type)}
        </span>
      ),
    },
    {
      accessorKey: 'loss_pct',
      header: 'Loss Severity',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <div className="w-16 h-2 bg-[var(--bg-subtle)] rounded-full overflow-hidden">
            <div className="h-full rounded-full" style={{ width: `${Math.min(row.original.loss_pct * 100, 100)}%`, backgroundColor: severityColor(row.original.loss_pct) }} />
          </div>
          <span className="font-mono font-bold text-xs" style={{ color: severityColor(row.original.loss_pct) }}>
            {(row.original.loss_pct * 100).toFixed(1)}%
          </span>
        </div>
      ),
    },
    {
      accessorKey: 'triggered',
      header: 'Payout Status',
      cell: ({ row }) => (
        row.original.triggered ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[var(--success-soft)] text-[var(--success)] rounded-md text-[10px] font-bold uppercase tracking-wider border border-[var(--success)]/20">
            <CheckCircle size={10} /> RECOMMENDED
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[var(--danger-soft)] text-[var(--danger)] rounded-md text-[10px] font-bold uppercase tracking-wider border border-[var(--danger)]/20">
            <XCircle size={10} /> NO PAYOUT
          </span>
        )
      ),
    },
    {
      accessorKey: 'payout_amount',
      header: 'Est. Amount',
      cell: ({ row }) => (
        <span className="font-mono text-[var(--primary)] font-bold">
          {row.original.triggered ? formatINR(row.original.payout_amount) : '—'}
        </span>
      ),
    }
  ], [expandedRows]);

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { sorting, rowSelection },
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 8 } },
  });

  return (
    <div className="space-y-6">
      
      {/* Vercel-style Command Bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-2 shadow-sm">
        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto px-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search operators..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 bg-transparent border-none focus:outline-none focus:ring-0 text-sm text-[var(--text-primary)] placeholder-gray-400 w-48 font-medium"
            />
          </div>
          <div className="h-6 w-px bg-[var(--border)] mx-2 shrink-0"></div>
          <select value={selectedDistrict} onChange={(e) => setSelectedDistrict(e.target.value)} className="bg-transparent border-none text-sm font-semibold text-[var(--text-secondary)] focus:ring-0 cursor-pointer">
            <option value="all">All Districts</option>
            {uniqueDistricts.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
          <select value={selectedCrop} onChange={(e) => setSelectedCrop(e.target.value)} className="bg-transparent border-none text-sm font-semibold text-[var(--text-secondary)] focus:ring-0 cursor-pointer">
            <option value="all">All Crops</option>
            {uniqueCrops.map(c => <option key={c} value={c}>{cropLabel(c)}</option>)}
          </select>
        </div>
        
        <div className="flex items-center gap-2 pr-2">
          {Object.keys(rowSelection).length > 0 && (
            <button className="flex items-center gap-2 px-3 py-1.5 bg-[var(--primary-soft)] text-[var(--primary)] rounded-lg text-xs font-bold transition-colors">
              <CheckCircle size={14} /> Process {Object.keys(rowSelection).length} Selected
            </button>
          )}
          <button className="flex items-center gap-2 px-3 py-1.5 bg-[var(--bg-subtle)] hover:bg-[var(--bg-card2)] text-[var(--text-secondary)] rounded-lg text-xs font-bold transition-colors border border-[var(--border)] shadow-sm">
            <Columns size={14} /> View
          </button>
          <button 
            onClick={() => alert("CSV Export is not supported in this version.")}
            className="flex items-center gap-2 px-3 py-1.5 bg-[var(--bg-subtle)] hover:bg-[var(--bg-card2)] text-[var(--text-secondary)] rounded-lg text-xs font-bold transition-colors border border-[var(--border)] shadow-sm opacity-50 cursor-not-allowed"
            title="Export CSV (Unsupported)"
          >
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {/* Main Data Table */}
      <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto min-h-[400px]">
          {filteredData.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[400px] text-center select-none">
              <Filter size={48} className="text-[var(--text-muted)] mb-4 opacity-50" />
              <p className="text-base font-extrabold text-[var(--text-primary)]">No assessments found</p>
              <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-sm">Try adjusting your filters or search query to find the plot data you're looking for.</p>
            </div>
          ) : (
            <table className="w-full text-left text-sm border-collapse">
              <thead className="bg-[var(--bg-subtle)] border-b border-[var(--border)]">
                {table.getHeaderGroups().map(headerGroup => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map(header => (
                      <th
                        key={header.id}
                        onClick={header.column.getToggleSortingHandler()}
                        className={`py-4 px-4 text-[10px] uppercase font-extrabold text-[var(--text-muted)] tracking-wider select-none ${header.column.getCanSort() ? 'cursor-pointer hover:text-[var(--text-primary)]' : ''}`}
                      >
                        <div className="flex items-center gap-2">
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {header.column.getIsSorted() === 'asc' ? <ChevronUp size={12} className="text-[var(--primary)]" /> :
                           header.column.getIsSorted() === 'desc' ? <ChevronDown size={12} className="text-[var(--primary)]" /> : null}
                        </div>
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {table.getRowModel().rows.map(row => {
                  const isExpanded = expandedRows[row.original.id];
                  return (
                    <React.Fragment key={row.original.id}>
                      <tr className={`hover:bg-[var(--bg-subtle)] transition-colors ${row.getIsSelected() ? 'bg-[var(--primary-soft)] hover:bg-[var(--primary-soft)]' : ''}`}>
                        {row.getVisibleCells().map(cell => (
                          <td key={cell.id} className="py-4 px-4">
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          </td>
                        ))}
                      </tr>
                      {isExpanded && (
                        <tr className="bg-[var(--bg-surface)] border-b border-[var(--border)]">
                          <td colSpan={columns.length} className="p-0">
                            {/* Expanded Nested Details */}
                            <div className="p-6 bg-gradient-to-br from-[var(--bg-card)] to-[var(--bg-surface)] shadow-inner">
                              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                
                                <div className="bg-[var(--bg-card)] p-5 rounded-xl border border-[var(--border)] shadow-sm">
                                  <h4 className="text-xs font-extrabold text-[var(--accent)] uppercase tracking-wider mb-4 flex items-center gap-2">
                                    <Satellite size={14} /> Telemetry Evidence
                                  </h4>
                                  <div className="space-y-3">
                                    <div className="flex justify-between items-center text-sm">
                                      <span className="text-[var(--text-secondary)] font-medium">NDVI Before</span>
                                      <span className="font-mono font-bold">{row.original.ndvi_before?.toFixed(3) ?? '—'}</span>
                                    </div>
                                    <div className="flex justify-between items-center text-sm pt-3 border-t border-[var(--border)]">
                                      <span className="text-[var(--text-secondary)] font-medium">NDVI After</span>
                                      <span className="font-mono font-bold" style={{ color: severityColor(row.original.loss_pct) }}>{row.original.ndvi_after?.toFixed(3) ?? '—'}</span>
                                    </div>
                                  </div>
                                </div>

                                <div className="bg-[var(--bg-card)] p-5 rounded-xl border border-[var(--border)] shadow-sm">
                                  <h4 className="text-xs font-extrabold text-[var(--primary)] uppercase tracking-wider mb-4 flex items-center gap-2">
                                    <Zap size={14} /> Parametric Logic
                                  </h4>
                                  <div className="font-mono text-xs text-[var(--text-secondary)] space-y-3">
                                    <div>
                                      <div className="text-[10px] text-gray-500 uppercase font-sans font-bold mb-1">Loss Formula</div>
                                      <div className="bg-[var(--bg-subtle)] p-2 rounded-lg border border-[var(--border)] font-semibold text-[var(--text-primary)]">
                                        Loss % = (NDVI_B - NDVI_A) / NDVI_B
                                      </div>
                                    </div>
                                    <div className="pt-2 border-t border-[var(--border)]">
                                      <div className="text-[10px] text-gray-500 uppercase font-sans font-bold mb-1">Trigger Execution</div>
                                      <div className="bg-[var(--bg-subtle)] p-2 rounded-lg border border-[var(--border)] font-semibold">
                                        {row.original.triggered 
                                          ? <span className="text-[var(--primary)]">Payout = {(row.original.loss_pct * 100).toFixed(1)}% × {row.original.area_ha.toFixed(1)}ha × ₹50k</span>
                                          : <span className="text-gray-500">Threshold (30%) not met.</span>}
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                <div className="bg-[var(--bg-card)] p-5 rounded-xl border border-[var(--border)] shadow-sm">
                                  <h4 className="text-xs font-extrabold text-[var(--warn)] uppercase tracking-wider mb-4 flex items-center gap-2">
                                    <Shield size={14} /> Confidence Scorecard
                                  </h4>
                                  <div className="space-y-3">
                                    <div className="flex items-center gap-3">
                                      <div className="text-3xl font-extrabold text-[var(--text-primary)] font-mono">{row.original.confidence_score}%</div>
                                      <span className="px-2.5 py-1 bg-[var(--warn-soft)] text-[var(--warn)] rounded-md text-[10px] font-bold uppercase tracking-wider border border-[var(--warn)]/20">
                                        {row.original.confidence_level.replace('_', ' ')}
                                      </span>
                                    </div>
                                    <div className="pt-3 border-t border-[var(--border)] text-xs text-[var(--text-secondary)] font-medium">
                                      Sources: {Object.keys(row.original.confidence_sources).length ? 'Copernicus SAR, Ground Telemetry' : 'Estimated Fallback'}
                                    </div>
                                  </div>
                                </div>

                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination Footer */}
        {filteredData.length > 0 && (
          <div className="p-4 border-t border-[var(--border)] bg-[var(--bg-card)] flex items-center justify-between">
            <div className="text-xs font-medium text-[var(--text-secondary)]">
              Showing <span className="font-bold text-[var(--text-primary)]">{table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}</span> to <span className="font-bold text-[var(--text-primary)]">{Math.min((table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize, filteredData.length)}</span> of <span className="font-bold text-[var(--text-primary)]">{filteredData.length}</span> entries
            </div>
            <div className="flex gap-2">
              <button onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} className="px-3 py-1.5 border border-[var(--border)] rounded-lg text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm">
                Previous
              </button>
              <button onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} className="px-3 py-1.5 border border-[var(--border)] rounded-lg text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm">
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
