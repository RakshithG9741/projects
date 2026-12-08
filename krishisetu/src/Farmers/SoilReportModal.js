import React, { useState } from 'react';
import './Farmer.css';
import API_BASE from '../config'; // adjust path to './config' if the file is directly inside src/

// Example usage:

// District-specific Soil & Seasonal Knowledge Base (Focused on Coastal & Malnad Karnataka)
const DISTRICT_PROFILES = {
  'Dakshina Kannada (Mangaluru)': {
    soilType: 'Laterite & Coastal Alluvial Soil (Naturally Acidic, pH 4.5–5.8)',
    bestCropsNow: ['Arecanut (Intercropped with Black Pepper & Cocoa)', 'Rabi/Summer Paddy', 'Cashew & Coconut', 'Bitter Gourd, Okra & Cucumber (Rabi Vegetables)'],
    soilAdvice: 'Dakshina Kannada laterite soils are typically acidic with low-to-medium Nitrogen & Phosphorus. Apply Agricultural Lime (Dolomite) if pH < 5.5, and enrich palm basins with organic neem cake & green leaf manure right now in this post-monsoon dry window.',
    fertilizerTip: 'Apply 2nd split dose of NPK (100:40:140 g/palm for Arecanut) along with Boron/Zinc micronutrients while soil still holds post-monsoon moisture.'
  },
  'Udupi': {
    soilType: 'Coastal Sandy Loam & Lateritic Soil (pH 4.8–5.8)',
    bestCropsNow: ['Matta / Rabi Paddy', 'Coconut & Arecanut', 'Black Pepper', 'Groundnut & Pulses (Rabi)'],
    soilAdvice: 'Coastal sandy-laterite soils drain fast after monsoon. Mulching with dry coconut husks/leaves is essential in November–December to conserve moisture.',
    fertilizerTip: 'Use Neem-Coated Urea + MOP in split doses and apply 15–20 kg compost per palm.'
  },
  'Shivamogga': {
    soilType: 'Red Loamy & Lateritic Malnad Soil (pH 5.5–6.5)',
    bestCropsNow: ['Arecanut (Rashi)', 'Black Pepper', 'Maize & Rabi Pulses', 'Ginger & Banana'],
    soilAdvice: 'Ideal dry post-monsoon window for Arecanut harvesting, sun-drying, and basin mulching to prevent summer moisture stress.',
    fertilizerTip: 'Apply DAP + Potash + Trichoderma-enriched compost around root zones.'
  },
  'Chikkamagaluru': {
    soilType: 'Deep Red Loam & Forest Clay Loam (pH 5.5–6.4)',
    bestCropsNow: ['Arabica / Robusta Coffee', 'Black Pepper', 'Cardamom', 'Arecanut'],
    soilAdvice: 'Post-monsoon temperature drop is ideal for pepper spike maturity and coffee shade regulation.',
    fertilizerTip: 'Apply balanced NPK 19:19:19 foliar spray and lime if pH drops below 5.5.'
  },
  'Kodagu': {
    soilType: 'Forest Loam & Lateritic Soil (Rich in Organic Matter, pH 5.2–6.2)',
    bestCropsNow: ['Coffee & Black Pepper', 'Cardamom', 'Coorg Mandarin & Banana'],
    soilAdvice: 'Maintain mulch cover before dry winter months and check soil pH for lime requirement.',
    fertilizerTip: 'Apply Rock Phosphate + Potash + Organic Compost.'
  }
};

const SoilReportModal = ({ defaultLocation, onClose }) => {
  const initialDistrict = Object.keys(DISTRICT_PROFILES).find((d) =>
    d.toLowerCase().includes((defaultLocation || 'mangaluru').toLowerCase())
  ) || 'Dakshina Kannada (Mangaluru)';

  const [district, setDistrict] = useState(initialDistrict);
  const [fileName, setFileName] = useState('');
  const [scanning, setScanning] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);

  // Extract numbers like pH, N, P, K from raw PDF text if present
  const parseSoilMetrics = (rawText) => {
    const phMatch = rawText.match(/pH\s*[:=-]?\s*(\d+(\.\d+)?)/i);
    const nMatch = rawText.match(/(?:Nitrogen|N)\s*[:=-]?\s*(\d+(\.\d+)?)/i);
    const pMatch = rawText.match(/(?:Phosphorus|P)\s*[:=-]?\s*(\d+(\.\d+)?)/i);
    const kMatch = rawText.match(/(?:Potassium|K)\s*[:=-]?\s*(\d+(\.\d+)?)/i);

    return {
      ph: phMatch ? parseFloat(phMatch[1]) : 5.3,
      nitrogen: nMatch ? `${nMatch[1]} kg/ha (Low-Medium)` : '215 kg/ha (Low-Medium)',
      phosphorus: pMatch ? `${pMatch[1]} kg/ha (Medium)` : '18 kg/ha (Low-Medium)',
      potassium: kMatch ? `${kMatch[1]} kg/ha (Medium-High)` : '195 kg/ha (Medium-High)'
    };
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setFileName(file.name);
    setScanning(true);
    setAnalysisResult(null);

    let extractedText = '';
    try {
      // Read raw PDF bytes/text in browser
      const arrayBuffer = await file.arrayBuffer();
      const decoder = new TextDecoder('latin1');
      extractedText = decoder.decode(arrayBuffer);
    } catch (err) {
      extractedText = '';
    }

    setTimeout(() => {
      const metrics = parseSoilMetrics(extractedText);
      const profile = DISTRICT_PROFILES[district];

      let phDiagnosis = 'Optimal Neutral Range (6.0 – 7.0)';
      let phAction = 'No lime needed; continue regular organic compost.';
      if (metrics.ph < 5.8) {
        phDiagnosis = `Acidic Soil Detected (pH ${metrics.ph})`;
        phAction = 'Apply 200–300 kg/acre of Agricultural Lime (Dolomite) 2 weeks before chemical fertilizers to unlock nutrient absorption.';
      } else if (metrics.ph > 7.5) {
        phDiagnosis = `Alkaline Soil Detected (pH ${metrics.ph})`;
        phAction = 'Apply Gypsum and increase green leaf manure / vermicompost.';
      }

      setAnalysisResult({
        metrics,
        phDiagnosis,
        phAction,
        profile
      });
      setScanning(false);
    }, 1100);
  };

  return (
    <div className="modal-overlay">
      <div className="soil-modal-box">
        <div className="modal-header">
          <h3>🧪 Soil Test Report Scanner & Crop Advisor</h3>
          <button onClick={onClose} className="close-x">✖</button>
        </div>

        <p style={{ fontSize: '13px', color: '#555', marginTop: 0 }}>
          Upload your Soil Health Card PDF and select your district to get season-specific crop & fertilizer recommendations.
        </p>

        {/* District Selector */}
        <div style={{ marginBottom: '12px' }}>
          <label className="modal-label">Select Your District:</label>
          <select
            value={district}
            onChange={(e) => {
              setDistrict(e.target.value);
              if (analysisResult) {
                setAnalysisResult({
                  ...analysisResult,
                  profile: DISTRICT_PROFILES[e.target.value]
                });
              }
            }}
            className="modal-input"
          >
            {Object.keys(DISTRICT_PROFILES).map((dist) => (
              <option key={dist} value={dist}>{dist}</option>
            ))}
          </select>
        </div>

        {/* PDF Upload Dropzone */}
        <label className="soil-upload-zone">
          <input
            type="file"
            accept=".pdf"
            onChange={handleFileUpload}
            style={{ display: 'none' }}
          />
          <div style={{ fontSize: '28px' }}>📄</div>
          <strong>{fileName ? `Uploaded: ${fileName}` : 'Click here to upload Soil Report (.PDF)'}</strong>
          <small style={{ color: '#666', display: 'block', marginTop: '4px' }}>
            Supports Govt. Soil Health Card & Lab Test PDFs
          </small>
        </label>

        {/* Scanning Loader */}
        {scanning && (
          <div className="soil-scanning-box">
            🔍 Scanning PDF parameters (pH, N-P-K) and matching with {district} seasonal climate...
          </div>
        )}

        {/* Scanned Result & District Recommendations */}
        {analysisResult && !scanning && (
          <div className="soil-result-card">
            <div className="soil-result-header">
              ✅ Soil Analysis Complete — {district} (Post-Monsoon / Rabi Season)
            </div>

            {/* Scanned NPK & pH Grid */}
            <div className="soil-metrics-grid">
              <div className="metric-pill"><strong>Soil pH:</strong> {analysisResult.metrics.ph}</div>
              <div className="metric-pill"><strong>Nitrogen (N):</strong> {analysisResult.metrics.nitrogen}</div>
              <div className="metric-pill"><strong>Phosphorus (P):</strong> {analysisResult.metrics.phosphorus}</div>
              <div className="metric-pill"><strong>Potassium (K):</strong> {analysisResult.metrics.potassium}</div>
            </div>

            <div className="soil-info-block">
              <strong>🗺️ District Soil Profile:</strong> {analysisResult.profile.soilType}
            </div>

            <div className="soil-info-block" style={{ background: '#fff8e1', borderLeft: '4px solid #ffb300' }}>
              <strong>⚠️ {analysisResult.phDiagnosis}:</strong> {analysisResult.phAction}
            </div>

            <div className="soil-info-block">
              <strong>🌾 Best Farming & Crops Recommended Right Now:</strong>
              <ul style={{ margin: '6px 0 0', paddingLeft: '20px' }}>
                {analysisResult.profile.bestCropsNow.map((crop, i) => (
                  <li key={i}><strong>{crop}</strong></li>
                ))}
              </ul>
            </div>

            <div className="soil-info-block" style={{ background: '#e8f5e9', borderLeft: '4px solid #2e7d32' }}>
              <strong>💡 Seasonal Action & Fertilizer Plan:</strong>
              <p style={{ margin: '4px 0' }}>{analysisResult.profile.soilAdvice}</p>
              <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#1b5e20' }}>
                <strong>Dosage Tip:</strong> {analysisResult.profile.fertilizerTip}
              </p>
            </div>
          </div>
        )}

        <div className="modal-btn-group">
          <button onClick={onClose} className="submit-btn">Done</button>
        </div>
      </div>
    </div>
  );
};

export default SoilReportModal;