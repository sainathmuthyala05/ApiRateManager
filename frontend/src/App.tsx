import { useState } from 'react';
import './App.css';

type TrafficPattern = 'Normal Traffic' | 'Burst Traffic' | 'Boundary Burst';

function App() {
  const [algorithm, setAlgorithm] = useState('Fixed Window');
  const [pattern, setPattern] = useState<TrafficPattern>('Normal Traffic');

  const [limit, setLimit] = useState(5);
  const [windowSize, setWindowSize] = useState(10);
  const [requestCount, setRequestCount] = useState(10);

  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Generate timestamps based on traffic pattern
  const generateRequests = () => {
    if (pattern === 'Normal Traffic') {
      return Array.from(
        { length: requestCount },
        (_, i) => i * 1000
      );
    }

    if (pattern === 'Burst Traffic') {
      return Array(requestCount).fill(0);
    }

    const windowMs = windowSize * 1000;
    const firstHalf = Math.ceil(requestCount / 2);

    return [
      ...Array.from(
        { length: firstHalf },
        (_, i) => windowMs - 2000 + i * 500
      ),
      ...Array.from(
        { length: requestCount - firstHalf },
        (_, i) => windowMs + i * 500
      )
    ];
  };

  // Connect frontend to backend
  const runSimulation = async () => {
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const requests = generateRequests();

      let endpoint = '';
      let body: any = {};

      if (algorithm === 'Fixed Window') {
        endpoint = 'fixed-window';
        body = {
          limit,
          windowSizeMs: windowSize * 1000,
          requests
        };
      } else if (algorithm === 'Sliding Window') {
        endpoint = 'sliding-window';
        body = {
          limit,
          windowSizeMs: windowSize * 1000,
          requests
        };
      } else {
        endpoint = 'token-bucket';
        body = {
          capacity: limit,
          refillRate: 1,
          requests,
          requestCost: 1
        };
      }

      const response = await fetch(
        `http://localhost:3000/api/rate-limit/${endpoint}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(body)
        }
      );

      if (!response.ok) {
        throw new Error('Backend request failed');
      }

      const data = await response.json();

      setResult({
        ...data,
        allowedRequests: data.allowedRequests ?? data.allowedCount,
        blockedRequests: data.blockedRequests ?? data.blockedCount
      });

    } catch (err) {
      setError(
        'Unable to connect to backend. Please check whether the backend server is running.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard">
      <header>
        <h1>API Rate Manager</h1>
        <p>API Rate Limiting Simulator & Benchmarking Platform</p>
      </header>

      <section className="simulation">
        <h2>Rate Limit Simulation</h2>

        <label>Select Algorithm</label>
        <select
          value={algorithm}
          onChange={(e) => setAlgorithm(e.target.value)}
        >
          <option>Fixed Window</option>
          <option>Sliding Window</option>
          <option>Token Bucket</option>
        </select>

        <label>Select Traffic Pattern</label>
        <select
          value={pattern}
          onChange={(e) => setPattern(e.target.value as TrafficPattern)}
        >
          <option>Normal Traffic</option>
          <option>Burst Traffic</option>
          <option>Boundary Burst</option>
        </select>

        <label>Request Limit / Bucket Capacity</label>
        <input
          type="number"
          min="1"
          value={limit}
          onChange={(e) => setLimit(Number(e.target.value))}
        />

        <label>Window Size (seconds)</label>
        <input
          type="number"
          min="1"
          value={windowSize}
          onChange={(e) => setWindowSize(Number(e.target.value))}
        />

        <label>Number of Requests</label>
        <input
          type="number"
          min="1"
          value={requestCount}
          onChange={(e) => setRequestCount(Number(e.target.value))}
        />

        <button onClick={runSimulation} disabled={loading}>
          {loading ? 'Running...' : 'Run Simulation'}
        </button>
      </section>

      {error && <p className="error">{error}</p>}

      {result && (
        <>
          <section className="stats">
            <div className="card">
              <h3>Total Requests</h3>
              <h2>{result.totalRequests}</h2>
            </div>

            <div className="card">
              <h3>Allowed Requests</h3>
              <h2>{result.allowedRequests}</h2>
            </div>

            <div className="card">
              <h3>Blocked Requests</h3>
              <h2>{result.blockedRequests}</h2>
            </div>
          </section>

          <section className="simulation">
            <h2>Request Results</h2>
            <p><strong>Algorithm:</strong> {algorithm}</p>
            <p><strong>Traffic Pattern:</strong> {pattern}</p>

            <table>
              <thead>
                <tr>
                  <th>Timestamp (ms)</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {result.results.map((request: any, index: number) => (
                  <tr key={index}>
                    <td>{request.timestamp}</td>
                    <td>{request.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
}

export default App;