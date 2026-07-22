import { formatINR, formatDate, ndviLabel } from '../utils';

export function triggerPrintReport(plot, assessment) {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Please allow popups to generate assessment reports.');
    return;
  }

  const generatedAt = new Date().toLocaleString();
  const hasAssessment = !!assessment;
  const lossPctStr = hasAssessment ? `${(assessment.loss_pct * 100).toFixed(1)}%` : 'Not assessed';
  const payoutStr = hasAssessment && assessment.triggered && assessment.payout
    ? formatINR(assessment.payout.amount_inr)
    : 'None';
  
  const ndviBeforeVal = assessment?.ndvi_before?.toFixed(2) ?? '—';
  const ndviAfterVal = assessment?.ndvi_after?.toFixed(2) ?? '—';
  const ndviDeltaVal = assessment?.ndvi_delta?.toFixed(2) ?? '—';
  const ndviBeforeLabel = assessment ? ndviLabel(assessment.ndvi_before) : '—';
  const ndviAfterLabel = assessment ? ndviLabel(assessment.ndvi_after) : '—';

  const scoreVal = assessment?.confidence_score !== null && assessment?.confidence_score !== undefined
    ? `${assessment.confidence_score}%`
    : 'Not calculated';
  const levelVal = assessment?.confidence_level
    ? assessment.confidence_level.replace('_', ' ').toUpperCase()
    : 'UNAVAILABLE';
  
  const factorsList = assessment?.confidence_factors?.map(f => `<li>${f}</li>`).join('') || '<li>No standard scorecard factors mapped</li>';
  const sourcesList = assessment?.confidence_sources
    ? Object.entries(assessment.confidence_sources).map(([k, v]) => `${k.toUpperCase()} (${v === 'latest_advisory_telemetry' ? 'Telemetry' : 'Mock'})`).join(', ')
    : 'Satellite telemetry';

  const reportHTML = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>FasalGuard Assessment Report - ${plot.farmer_name}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
          body {
            font-family: 'Inter', sans-serif;
            color: #1f2937;
            background-color: #ffffff;
            padding: 40px;
            line-height: 1.5;
          }
          .header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 2px solid #10b981;
            padding-bottom: 16px;
            margin-bottom: 24px;
          }
          .logo {
            font-size: 22px;
            font-weight: 800;
            color: #10b981;
            letter-spacing: -0.02em;
          }
          .title-area {
            text-align: right;
          }
          .title-area h1 {
            margin: 0;
            font-size: 12px;
            color: #4b5563;
            text-transform: uppercase;
            letter-spacing: 0.08em;
          }
          .title-area p {
            margin: 4px 0 0 0;
            font-size: 10px;
            color: #9ca3af;
          }
          .grid-2 {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 24px;
            margin-bottom: 24px;
          }
          .card {
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            padding: 16px;
            background-color: #f9fafb;
          }
          .card-title {
            font-size: 10px;
            font-weight: 700;
            text-transform: uppercase;
            color: #6b7280;
            letter-spacing: 0.08em;
            margin-bottom: 12px;
            border-bottom: 1px solid #e5e7eb;
            padding-bottom: 6px;
          }
          .data-row {
            display: flex;
            justify-content: space-between;
            padding: 6px 0;
            border-bottom: 1px dashed #f3f4f6;
            font-size: 12px;
          }
          .data-row:last-child {
            border-bottom: none;
          }
          .label {
            color: #4b5563;
          }
          .value {
            font-weight: 600;
            color: #111827;
          }
          .payout-card {
            border: 1px solid #bbf7d0;
            border-radius: 8px;
            padding: 20px;
            text-align: center;
            background-color: #f0fdf4;
            margin-bottom: 24px;
          }
          .payout-card.no-payout {
            background-color: #fef2f2;
            border-color: #fecaca;
          }
          .payout-label {
            font-size: 11px;
            font-weight: 700;
            text-transform: uppercase;
            color: #6b7280;
            letter-spacing: 0.05em;
          }
          .payout-amount {
            font-size: 32px;
            font-weight: 800;
            color: #10b981;
            margin: 8px 0;
          }
          .payout-card.no-payout .payout-amount {
            color: #ef4444;
          }
          .payout-status {
            font-size: 10px;
            font-weight: 700;
            text-transform: uppercase;
            color: #059669;
          }
          .payout-card.no-payout .payout-status {
            color: #dc2626;
          }
          .formula-box {
            background-color: #f3f4f6;
            border: 1px solid #e5e7eb;
            border-radius: 6px;
            padding: 12px;
            font-family: monospace;
            font-size: 11px;
            color: #374151;
            margin-bottom: 24px;
          }
          .formula-line {
            margin-bottom: 4px;
          }
          .formula-calc {
            color: #6b7280;
            padding-left: 12px;
          }
          .factors-list {
            margin: 0;
            padding-left: 16px;
            font-size: 12px;
            color: #374151;
          }
          .factors-list li {
            margin-bottom: 6px;
          }
          .disclaimer {
            font-size: 10px;
            color: #6b7280;
            border-top: 1px solid #e5e7eb;
            padding-top: 12px;
            margin-top: 32px;
            text-align: justify;
            line-height: 1.4;
          }
          @media print {
            body { padding: 20px; }
            button { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="logo">FasalGuard</div>
          <div class="title-area">
            <h1>Satellite Crop Loss Decision-Support Report</h1>
            <p>Generated: ${generatedAt} · Operator Session</p>
          </div>
        </div>

        <div class="payout-card ${assessment.triggered ? '' : 'no-payout'}">
          <div class="payout-label">Recommended Payout Summary</div>
          <div class="payout-amount">
            ${assessment.triggered ? payoutStr : 'None (Below Threshold)'}
          </div>
          <div class="payout-status">
            Recommendation: ${assessment.triggered ? 'PAYOUT RECOMMENDED' : 'NO PAYOUT RECOMMENDED'}
          </div>
        </div>

        <div class="grid-2">
          <!-- Left Card: Plot Metadata -->
          <div class="card">
            <div class="card-title">Enrolled Farm Plot Metadata</div>
            <div class="data-row">
              <span class="label">Farmer Name</span>
              <span class="value">${plot.farmer_name}</span>
            </div>
            <div class="data-row">
              <span class="label">District Location</span>
              <span class="value">${plot.district}</span>
            </div>
            <div class="data-row">
              <span class="label">Crop Type</span>
              <span class="value">${plot.crop_type}</span>
            </div>
            <div class="data-row">
              <span class="label">Registered Area</span>
              <span class="value">${plot.area_ha.toFixed(1)} ha</span>
            </div>
          </div>

          <!-- Right Card: Satellite Telemetry Evidence -->
          <div class="card">
            <div class="card-title">Satellite Telemetry Evidence</div>
            <div class="data-row">
              <span class="label">NDVI Index Before Damage</span>
              <span class="value">${ndviBeforeVal} (${ndviBeforeLabel})</span>
            </div>
            <div class="data-row">
              <span class="label">NDVI Index After Damage</span>
              <span class="value">${ndviAfterVal} (${ndviAfterLabel})</span>
            </div>
            <div class="data-row">
              <span class="label">Crop Loss Evidence (Delta)</span>
              <span class="value">${lossPctStr}</span>
            </div>
            <div class="data-row">
              <span class="label">Decision Payout Threshold</span>
              <span class="value">30.0% loss</span>
            </div>
          </div>
        </div>

        <div class="grid-2">
          <!-- Left Card: Decision Confidence -->
          <div class="card">
            <div class="card-title">Decision Confidence Analysis</div>
            <div class="data-row">
              <span class="label">Confidence Score</span>
              <span class="value">${scoreVal}</span>
            </div>
            <div class="data-row">
              <span class="label">Confidence Level</span>
              <span class="value">${levelVal}</span>
            </div>
            <div style="margin-top: 10px;">
              <span class="label" style="font-size: 10px; font-weight: 700; text-transform: uppercase; display: block; margin-bottom: 6px;">Scoring Factors:</span>
              <ul class="factors-list">
                ${factorsList}
              </ul>
            </div>
          </div>

          <!-- Right Card: Verification Sources -->
          <div class="card">
            <div class="card-title">Parametric Calculation Walkthrough</div>
            <div class="formula-box">
              <div class="formula-line">Loss Ratio = (NDVI Before - NDVI After) / NDVI Before</div>
              <div class="formula-calc">= (${ndviBeforeVal} - ${ndviAfterVal}) / ${ndviBeforeVal} = ${lossPctStr}</div>
              <div class="formula-line" style="margin-top: 10px; border-top: 1px solid #e5e7eb; padding-top: 8px;">Recommended Payout = Loss % × Area × Sum Insured</div>
              ${assessment.triggered ? `
                <div class="formula-calc">= ${lossPctStr} × ${plot.area_ha.toFixed(1)} ha × ₹50,000/ha</div>
                <div class="formula-calc" style="font-weight: bold; color: #10b981;">= ${payoutStr}</div>
              ` : `
                <div class="formula-calc">= Crop loss is below the 30% decision threshold</div>
                <div class="formula-calc" style="font-weight: bold; color: #ef4444;">= ₹0 recommended payout</div>
              `}
            </div>
            <div class="data-row">
              <span class="label">Evidence Source</span>
              <span class="value" style="font-size: 10px;">${sourcesList}</span>
            </div>
          </div>
        </div>

        <div class="disclaimer">
          <strong>Operator Review Disclaimer:</strong> This decision-support report is generated automatically based on parametric satellite telemetry indices and vegetation metrics. This document represents a recommendation for claims verification and does not constitute a final approved claim or guaranteed payout. The insurer/government operator must review this report against standard underwriting and settlement rules.
        </div>

        <script>
          window.onload = function() {
            window.print();
          }
        </script>
      </body>
    </html>
  `;

  printWindow.document.write(reportHTML);
  printWindow.document.close();
}
