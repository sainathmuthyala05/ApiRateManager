import { useState } from 'react';
import './App.css';
import * as XLSX from 'xlsx-js-style';

type AlgorithmName =
  | 'Fixed Window'
  | 'Sliding Window'
  | 'Token Bucket';

type RequestResult = {
  timestamp: number;
  status: string;
  remaining?: number;
  remainingTokens?: number;
  estimatedCount?: number;
};

type SimulationResult = {
  algorithm: string;
  totalRequests: number;
  allowedRequests: number;
  blockedRequests: number;
  executionTimeMs: number;
  results: RequestResult[];
};

const API_URL = 'http://localhost:3000/api/rate-limit';

const algorithms: AlgorithmName[] = [
  'Fixed Window',
  'Sliding Window',
  'Token Bucket'
];

function App() {
  const [algorithm, setAlgorithm] =
    useState<AlgorithmName>('Fixed Window');

  const [trafficPattern, setTrafficPattern] =
    useState('Uniform');

  const [requestCount, setRequestCount] = useState(20);
  const [limit, setLimit] = useState(5);
  const [windowSize, setWindowSize] = useState(10);
  const [refillRate, setRefillRate] = useState(2);
  const [requestCost, setRequestCost] = useState(1);

  const [results, setResults] = useState<SimulationResult[]>([]);
  const [boundaryBurstResults, setBoundaryBurstResults] = useState<SimulationResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const generateRequests = (): number[] => {
    const requests: number[] = [];

    for (let i = 0; i < requestCount; i++) {
      let timestamp = 0;

      if (trafficPattern === 'Uniform') {
        timestamp = i * 1000;
      }  else if (trafficPattern === 'Burst') {
  const half = Math.floor(requestCount / 2);

  timestamp =
    i < half
      ? 9000 + i * 100
      : 10000 + (i - half) * 100;
} else {
        timestamp = Math.floor(
          Math.random() * requestCount * 1000
        );
      }

      requests.push(timestamp);
    }

    return requests.sort((a, b) => a - b);
  };

 const runAlgorithm = async (
  selectedAlgorithm: AlgorithmName,
  requests: number[],
  config?: {
    limit?: number;
    windowSize?: number;
    refillRate?: number;
    requestCost?: number;
  }
): Promise<SimulationResult> => {
  const testLimit = config?.limit ?? limit;
  const testWindowSize = config?.windowSize ?? windowSize;
  const testRefillRate = config?.refillRate ?? refillRate;
  const testRequestCost = config?.requestCost ?? requestCost;
    let endpoint = '';
    let body: Record<string, unknown> = {};

    if (selectedAlgorithm === 'Fixed Window') {
      endpoint = 'fixed-window';

      body = {
        limit: testLimit,
        windowSizeMs: testWindowSize * 1000,
        requests
      };
    } else if (selectedAlgorithm === 'Sliding Window') {
      endpoint = 'sliding-window';

      body = {
        limit,
        windowSizeMs: testWindowSize * 1000,
        requests
      };
    } else {
      endpoint = 'token-bucket';

      body = {
        capacity: testLimit,
        refillRate: testRefillRate,
        requests,
        requestCost: testRequestCost
      };
    }

    const startTime = performance.now();

    const response = await fetch(`${API_URL}/${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      let message = `${selectedAlgorithm} simulation failed`;

      try {
        const errorData = await response.json();
        message =
          errorData.message ||
          errorData.error ||
          message;
      } catch {
        // Keep the default error message.
      }

      throw new Error(message);
    }

    const data = await response.json();
    const executionTimeMs = performance.now() - startTime;

    return {
      algorithm: data.algorithm ?? selectedAlgorithm,
      totalRequests: data.totalRequests ?? requests.length,
      allowedRequests:
        data.allowedRequests ?? data.allowedCount ?? 0,
      blockedRequests:
        data.blockedRequests ?? data.blockedCount ?? 0,
      executionTimeMs,
      results: Array.isArray(data.results)
        ? data.results
        : []
    };
  };

  const handleRunSimulation = async () => {
    setLoading(true);
    setError('');
    setResults([]);

    try {
      const requests = generateRequests();
      const result = await runAlgorithm(algorithm, requests);
      setResults([result]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong while running the simulation.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCompareAlgorithms = async () => {
    setLoading(true);
    setError('');
    setResults([]);

    try {
      const requests = generateRequests();

      const comparisonResults = await Promise.all(
        algorithms.map((item) =>
          runAlgorithm(item, requests)
        )
      );

      setResults(comparisonResults);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to compare algorithms.'
      );
    } finally {
      setLoading(false);
    }
  };
const handleBoundaryBurst = async () => {
  setLoading(true);
  setError('');
  setBoundaryBurstResults([]);

  const requests = [
    9000, 9100, 9200, 9300, 9400,
    10000, 10100, 10200, 10300, 10400
  ];

  const config = {
    limit: 5,
    windowSize: 10,
    refillRate: 2,
    requestCost: 1
  };

  try {
    const burstResults = await Promise.all(
      algorithms.map((item) =>
        runAlgorithm(item, requests, config)
      )
    );

    setBoundaryBurstResults(burstResults);
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : 'Unable to run Boundary Burst test.'
    );
  } finally {
    setLoading(false);
  }
};
  const clearResults = () => {
    setResults([]);
    setError('');
  };

  const getAcceptanceRate = (result: SimulationResult) => {
    if (result.totalRequests === 0) return 0;

    return (
      (result.allowedRequests / result.totalRequests) * 100
    );
  };

  // Download benchmark results as a CSV file.
 // Download benchmark results as an Excel file
const downloadResults = () => {
  if (results.length === 0) return;

  const rows = results.map((result) => ({
    Algorithm: result.algorithm,
    'Total Requests': result.totalRequests,
    Allowed: result.allowedRequests,
    Blocked: result.blockedRequests,
    'Acceptance Rate': `${getAcceptanceRate(result).toFixed(2)}%`,
    'Execution Time (ms)': result.executionTimeMs,
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  // Style the heading row
  const headerStyle = {
    fill: { fgColor: { rgb: '17365D' } },
    font: { bold: true, color: { rgb: 'FFFFFF' }, sz: 12 },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: {
      top: { style: 'thin', color: { rgb: '000000' } },
      bottom: { style: 'thin', color: { rgb: '000000' } },
    },
  };

  // Apply heading style to all six columns
  ['A1', 'B1', 'C1', 'D1', 'E1', 'F1'].forEach((cell) => {
    if (worksheet[cell]) worksheet[cell].s = headerStyle;
  });

  // Add colors and borders to data rows
  for (let row = 2; row <= rows.length + 1; row++) {
    ['A', 'B', 'C', 'D', 'E', 'F'].forEach((column) => {
      const cell = worksheet[`${column}${row}`];
      if (cell) {
        cell.s = {
          border: {
            top: { style: 'thin', color: { rgb: 'D9E2F3' } },
            bottom: { style: 'thin', color: { rgb: 'D9E2F3' } },
          },
          alignment: { horizontal: 'center' },
        };
      }
    });

    if (worksheet[`C${row}`]) {
      worksheet[`C${row}`].s = {
        fill: { fgColor: { rgb: 'E2F0D9' } },
        font: { color: { rgb: '008000' }, bold: true },
      };
    }

    if (worksheet[`D${row}`]) {
      worksheet[`D${row}`].s = {
        fill: { fgColor: { rgb: 'FCE4D6' } },
        font: { color: { rgb: 'C00000' }, bold: true },
      };
    }
  }

  worksheet['!rows'] = [{ hpt: 25 }];

  worksheet['!cols'] = [
    { wch: 20 },
    { wch: 18 },
    { wch: 14 },
    { wch: 14 },
    { wch: 18 },
    { wch: 22 },
  ];

  const workbook = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    workbook,
    worksheet,
    'Benchmark Results'
  );

  XLSX.writeFile(workbook, 'ApiRateManager-Benchmark.xlsx');
};

  const totalAllowed = results.reduce(
    (sum, result) => sum + result.allowedRequests,
    0
  );

  const totalBlocked = results.reduce(
    (sum, result) => sum + result.blockedRequests,
    0
  );

  const averageAcceptanceRate =
    results.length > 0
      ? results.reduce(
          (sum, result) =>
            sum + getAcceptanceRate(result),
          0
        ) / results.length
      : 0;

  const bestAlgorithm =
    results.length > 0
      ? [...results].sort(
          (a, b) =>
            getAcceptanceRate(b) -
            getAcceptanceRate(a)
        )[0]
      : null;

  const isAllowed = (status: string) =>
    status.toLowerCase() === 'allowed';

  return (
    <div className="app">
      <header className="hero">
        <div className="hero-content">
          <div className="brand-mark">AR</div>

          <div>
            <p className="eyebrow">DEVELOPER TOOLKIT</p>
            <h1>ApiRateManager</h1>
            <p className="hero-description">
              Rate Limiting Simulator &amp; Benchmarking Platform
            </p>
          </div>
        </div>

        <div className="hero-status">
          <span className="status-indicator" />
          Backend API
        </div>
      </header>

      <main className="dashboard">
        <section className="intro-section">
          <p className="section-kicker">
            SIMULATION DASHBOARD
          </p>
          <h2>Configure your API simulation</h2>
          <p>
            Test different rate-limiting algorithms and compare
            how they handle incoming requests.
          </p>
        </section>

        <section className="simulation">
          <div className="panel-heading">
            <div>
              <span className="step-label">STEP 01</span>
              <h2>Simulation Settings</h2>
            </div>
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="algorithm">
                Rate Limiting Algorithm
              </label>
              <select
                id="algorithm"
                value={algorithm}
                onChange={(e) =>
                  setAlgorithm(e.target.value as AlgorithmName)
                }
              >
                {algorithms.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="traffic">Traffic Pattern</label>
              <select
                id="traffic"
                value={trafficPattern}
                onChange={(e) =>
                  setTrafficPattern(e.target.value)
                }
              >
                <option value="Uniform">Uniform Traffic</option>
                <option value="Burst">Burst Traffic</option>
                <option value="Random">Random Traffic</option>
              </select>
            </div>


            <div className="form-group">
              <label htmlFor="requestCount">
                Number of Requests
              </label>
              <input
                id="requestCount"
                type="number"
                min="1"
                max="1000"
                value={requestCount}
                onChange={(e) =>
                  setRequestCount(
                    Math.min(1000, Math.max(1, Number(e.target.value)))
                  )
                }
              />
            </div>
            <div className="form-group">
              <label htmlFor="limit">
                Request Limit / Bucket Capacity
              </label>
              <input
                id="limit"
                type="number"
                min="1"
                value={limit}
                onChange={(e) =>
                  setLimit(Math.max(1, Number(e.target.value)))
                }
              />
            </div>

            <div className="form-group">
              <label htmlFor="windowSize">
                Window Size (seconds)
              </label>
              <input
                id="windowSize"
                type="number"
                min="1"
                value={windowSize}
                onChange={(e) =>
                  setWindowSize(
                    Math.max(1, Number(e.target.value))
                  )
                }
              />
            </div>

            <div className="form-group">
              <label htmlFor="refillRate">
                Token Refill Rate (per second)
              </label>
              <input
                id="refillRate"
                type="number"
                min="0"
                step="0.1"
                value={refillRate}
                onChange={(e) =>
                  setRefillRate(
                    Math.max(0, Number(e.target.value))
                  )
                }
              />
            </div>

            <div className="form-group">
              <label htmlFor="requestCost">
                Token Request Cost
              </label>
              <input
                id="requestCost"
                type="number"
                min="0.1"
                step="0.1"
                value={requestCost}
                onChange={(e) =>
                  setRequestCost(
                    Math.max(0.1, Number(e.target.value))
                  )
                }
              />
            </div>
          </div>
          <div className="form-actions">
            <button
              className="primary-button"
              onClick={handleRunSimulation}
              disabled={loading}
            >
              {loading ? 'Running...' : 'Run Simulation'}
            </button>

            <button
              className="secondary-button"
              onClick={handleCompareAlgorithms}
              disabled={loading}
            >
              {loading
                ? 'Comparing...'
                : 'Compare All Algorithms'}
            </button>
                            <button
                className="secondary-button"
                onClick={handleBoundaryBurst}
                disabled={loading}
              >
                Run Boundary Burst Test
              </button>


            <button
              className="clear-button"
              onClick={clearResults}
              disabled={loading}
            >
              Clear Results
            </button>
          </div>

          {error && (
            <div className="error-message">
              <strong>Error:</strong>
              <span>{error}</span>
            </div>
          )}
        </section>
          {boundaryBurstResults.length > 0 && (
  <section className="results-panel">
    <div className="panel-heading">
      <div>
        <span className="step-label">SPECIAL TEST</span>
        <h2>Boundary Burst Demonstration</h2>
        <p>
          Results using 10 requests around the 10-second window boundary.
        </p>
      </div>
    </div>
    {boundaryBurstResults.map((result) => (
      <div className="result-card" key={result.algorithm}>
        <h3>{result.algorithm}</h3>

        <div className="result-meta">
          <span>Total: <strong>{result.totalRequests}</strong></span>
          <span>
            Allowed: <strong className="allowed-text">
              {result.allowedRequests}
            </strong>
          </span>
          <span>
            Blocked: <strong className="blocked-text">
              {result.blockedRequests}
            </strong>
          </span>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Request</th>
                <th>Timestamp (ms)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {result.results.map((request, index) => {
                const allowed = isAllowed(request.status);

                return (
                  <tr key={index}>
                    <td>#{index + 1}</td>
                    <td>{request.timestamp}</td>
                    <td>
                      <span
                        className={`status-pill ${
                          allowed ? 'allowed' : 'blocked'
                        }`}
                      >
                        {allowed ? 'Allowed' : 'Blocked'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    ))}
  
  </section>


)}
        {results.length > 0 && (
          <>
            <section className="stats">
              <div className="stat-card">
                <div className="stat-icon blue-icon">✓</div>
                <p>Total Allowed</p>
                <h2>{totalAllowed}</h2>
              </div>

              <div className="stat-card">
                <div className="stat-icon red-icon">×</div>
                <p>Total Blocked</p>
                <h2>{totalBlocked}</h2>
              </div>

              <div className="stat-card">
                <div className="stat-icon green-icon">%</div>
                <p>Average Acceptance Rate</p>
                <h2>{averageAcceptanceRate.toFixed(1)}%</h2>
              </div>

              <div className="stat-card">
                <div className="stat-icon blue-icon">★</div>
                <p>Highest Acceptance Rate</p>
                <h2>
                  {bestAlgorithm
                    ? `${getAcceptanceRate(bestAlgorithm).toFixed(1)}%`
                    : '0%'}
                </h2>
              </div>
            </section>

            <section className="results-panel">
              <div className="panel-heading">
                <div>
                  <span className="step-label">STEP 02</span>
                  <h2>Simulation Results</h2>
                </div>
              </div>

              {results.map((result, index) => (
                <div
                  className="result-card"
                  key={`${result.algorithm}-${index}`}
                >
                  <h3>{result.algorithm}</h3>

                  <div className="result-meta">
                    <span>
                      Total: <strong>{result.totalRequests}</strong>
                    </span>
                    <span>
                      Allowed:{' '}
                      <strong className="allowed-text">
                        {result.allowedRequests}
                      </strong>
                    </span>
                    <span>
                      Blocked:{' '}
                      <strong className="blocked-text">
                        {result.blockedRequests}
                      </strong>
                    </span>
                    <span>
                      Acceptance:{' '}
                      <strong>
                        {getAcceptanceRate(result).toFixed(1)}%
                      </strong>
                    </span>
                    <span>
                      Execution:{' '}
                      <strong>
                        {result.executionTimeMs.toFixed(3)} ms
                      </strong>
                    </span>
                  </div>

                  <div className="table-wrapper">
                    <table>
                      <thead>
                        <tr>
                          <th>Request</th>
                          <th>Timestamp (ms)</th>
                          <th>Status</th>
                          <th>Remaining</th>
                        </tr>
                      </thead>

                      <tbody>
                        {result.results.map(
                          (request, requestIndex) => {
                            const allowed = isAllowed(request.status);

                            const remaining =
                              request.remaining ??
                              request.remainingTokens ??
                              request.estimatedCount ??
                              '-';

                            return (
                              <tr key={requestIndex}>
                                <td>#{requestIndex + 1}</td>
                                <td>{request.timestamp}</td>
                                <td>
                                  <span
                                    className={`status-pill ${
                                      allowed ? 'allowed' : 'blocked'
                                    }`}
                                  >
                                    {allowed ? 'Allowed' : 'Blocked'}
                                  </span>
                                </td>
                                <td>{remaining}</td>
                              </tr>
                            );
                          }
                        )}

                        {result.results.length === 0 && (
                          <tr>
                            <td colSpan={4}>
                              No individual request results were returned.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </section>
              <section className="timeline-section">
  <div className="panel-heading">
    <div>
      <span className="step-label">VISUALIZATION</span>
      <h2>Request Timeline</h2>
    </div>
  </div>

  {results.map((result) => {
    if (result.results.length === 0) return null;

    const timestamps = result.results.map(
      (request) => request.timestamp
    );

    const minTime = Math.min(...timestamps);
    const maxTime = Math.max(...timestamps);
    const timeRange = maxTime - minTime || 1;

    return (
      <div className="timeline-item" key={result.algorithm}>
        <h3>{result.algorithm}</h3>

        <div
          style={{
            position: 'relative',
            height: '55px',
            background: '#e5e7eb',
            borderRadius: '8px',
            margin: '20px 0'
          }}
        >
          {result.results.map((request, index) => {
            const position =
              ((request.timestamp - minTime) / timeRange) * 100;

            return (
              <span
                key={index}
                title={`Request ${index + 1}: ${request.status} at ${request.timestamp} ms`}
                style={{
                  position: 'absolute',
                  left: `${position}%`,
                  top: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: '13px',
                  height: '13px',
                  borderRadius: '50%',
                  background: isAllowed(request.status)
                    ? '#16a34a'
                    : '#dc2626',
                  border: '2px solid white'
                }}
              />
            );
          })}
        </div>
      </div>
    );
  })}
</section>
            <section className="comparison-section">
              <div className="panel-heading">
                <div>
                  <span className="step-label">STEP 03</span>
                  <h2>Algorithm Comparison</h2>
                </div>
              </div>

              <div className="comparison-legend">
                <span>
                  <i className="legend-allowed" />
                  Allowed
                </span>
                <span>
                  <i className="legend-blocked" />
                  Blocked
                </span>
              </div>

              {results.map((result) => {
                const allowedRate = getAcceptanceRate(result);
                const blockedRate =
                  result.totalRequests > 0
                    ? (result.blockedRequests /
                        result.totalRequests) * 100
                    : 0;

                return (
                  <div
                    className="comparison-item"
                    key={result.algorithm}
                  >
                    <div className="comparison-title-row">
                      <strong>{result.algorithm}</strong>
                      <span>
                        {allowedRate.toFixed(1)}% accepted
                      </span>
                    </div>

                    <div className="comparison-bar">
                      <div
                        className="bar-allowed"
                        style={{ width: `${allowedRate}%` }}
                      />
                      <div
                        className="bar-blocked"
                        style={{ width: `${blockedRate}%` }}
                      />
                    </div>

                    <div className="comparison-values">
                      <span className="allowed-text">
                        Allowed: {result.allowedRequests}
                      </span>
                      <span className="blocked-text">
                        Blocked: {result.blockedRequests}
                      </span>
                    </div>

                    <p className="execution-time">
                      Execution time: {result.executionTimeMs.toFixed(3)} ms
                    </p>
                  </div>
                );
              })}
            </section>

            <section className="benchmark-section">
              <div className="panel-heading">
                <div>
                  <span className="step-label">STEP 04</span>
                  <h2>Benchmark Summary</h2>
                </div>
              </div>

              <button
                className="download-button"
                onClick={downloadResults}
                disabled={results.length === 0}
              >
                Download Benchmark Results
              </button>

              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Algorithm</th>
                      <th>Total Requests</th>
                      <th>Allowed</th>
                      <th>Blocked</th>
                      <th>Acceptance Rate</th>
                      <th>Execution Time</th>
                    </tr>
                  </thead>

                  <tbody>
                    {results.map((result) => (
                      <tr key={result.algorithm}>
                        <td>{result.algorithm}</td>
                        <td>{result.totalRequests}</td>
                        <td>{result.allowedRequests}</td>
                        <td>{result.blockedRequests}</td>

                        <td>
                          {getAcceptanceRate(result).toFixed(1)}%
                        </td>

                        <td>
                          {result.executionTimeMs.toFixed(3)} ms
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="benchmark-note">
                Execution time measures the frontend-observed duration
                of each API request, including network communication.
              </p>

            </section>

          </>
        )}

      </main>

      <footer className="app-footer">
        <p>
          ApiRateManager · Developer Rate Limiting Simulator
        </p>
      </footer>
    </div>
  );
}

export default App;