import { useEffect, useState } from 'react';
import './App.css';

type View = 'customer' | 'management';
type Algorithm = 'fixed-window' | 'sliding-window' | 'token-bucket';
type Token = { id: string; tokenNumber: string; status: string; createdAt: string; algorithm: Algorithm };
type Queue = { totalGenerated: number; waitingCustomers: number; completedTokens: number; currentCalledToken: Token | null; tokens: Token[] };
type Config = { algorithm: Algorithm; limit: number; windowSizeMs: number; capacity: number; refillRate: number; requestCost: number };

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';

function App() {
  const [view, setView] = useState<View>('customer');
  const [token, setToken] = useState<Token | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [queue, setQueue] = useState<Queue | null>(null);
  const [config, setConfig] = useState<Config | null>(null);
  const [savingConfig, setSavingConfig] = useState(false);

  const loadQueue = async () => {
    const response = await fetch(`${API_URL}/restaurant/queue`);
    if (!response.ok) throw new Error('Unable to load the queue.');
    setQueue(await response.json());
  };

  useEffect(() => {
    if (view !== 'management') return;
    const loadManagementData = async () => {
      try {
        const [queueResponse, configResponse] = await Promise.all([
          fetch(`${API_URL}/restaurant/queue`),
          fetch(`${API_URL}/restaurant/config`)
        ]);
        if (!queueResponse.ok || !configResponse.ok) throw new Error('Unable to load restaurant management data.');
        setQueue(await queueResponse.json());
        const configData = await configResponse.json();
        setConfig(configData.config);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load restaurant management data.');
      }
    };
    void loadManagementData();
  }, [view]);

  const generateToken = async () => {
    setLoading(true); setMessage(''); setError('');
    try {
      const response = await fetch(`${API_URL}/restaurant/tokens`, { method: 'POST' });
      const data = await response.json();
      if (response.status === 429) {
        setError(`${data.message} Try again in about ${Math.max(1, Math.ceil((data.retryAfterMs ?? 1000) / 1000))} seconds.`);
        return;
      }
      if (!response.ok) throw new Error(data.error ?? 'Unable to generate a token.');
      setToken(data.token);
      setMessage(`Your token ${data.token.tokenNumber} is ready. Please wait for your turn.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to the restaurant service.');
    } finally { setLoading(false); }
  };

  const managementAction = async (url: string, options?: RequestInit) => {
    setError('');
    try {
      const response = await fetch(`${API_URL}${url}`, options);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? 'The action could not be completed.');
      await loadQueue();
    } catch (err) { setError(err instanceof Error ? err.message : 'The action could not be completed.'); }
  };

  const resetQueue = async () => {
    if (!window.confirm('Reset the entire queue? All waiting, called, and completed tokens will be removed.')) return;

    setError('');
    try {
      const response = await fetch(`${API_URL}/restaurant/queue/reset`, { method: 'POST' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? 'Unable to reset the queue.');
      setQueue(data.queue);
      setToken(null);
      setMessage(data.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset the queue.');
    }
  };

  const saveConfig = async () => {
    if (!config) return;
    setSavingConfig(true); setError('');
    try {
      const response = await fetch(`${API_URL}/restaurant/config`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(config) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? 'Unable to save configuration.');
      setConfig(data.config); setMessage('Rate-limit configuration saved.');
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to save configuration.'); }
    finally { setSavingConfig(false); }
  };

  const updateNumber = (field: keyof Config, value: number) => setConfig(current => current ? { ...current, [field]: value } : current);

  return (
    <main className="app-shell">
      <header className="topbar">
        <div><span className="eyebrow">QUEUE &amp; TABLE</span><h1>TableReady</h1></div>
        <nav><button className={view === 'customer' ? 'nav-button active' : 'nav-button'} onClick={() => { setView('customer'); setError(''); }}>Customer</button><button className={view === 'management' ? 'nav-button active' : 'nav-button'} onClick={() => { setView('management'); setMessage(''); }}>Management</button></nav>
      </header>
      {error && <div className="notice error">{error}</div>}
      {message && <div className="notice success">{message}</div>}

      {view === 'customer' ? (
        <section className="customer-page">
          <div className="hero-copy"><span className="eyebrow">WELCOME TO TABLE READY</span><h2>Skip the line.<br /><em>Enjoy your table.</em></h2><p>Get your place in the queue from wherever you are. We’ll keep your token safe while you wait.</p></div>
          <div className="token-panel"><div className="plate-mark">TR</div><h3>Ready when you are</h3><p>Tap once to get today’s next available token.</p><button className="primary-button" onClick={generateToken} disabled={loading}>{loading ? 'Generating…' : 'Generate my token'} <span>→</span></button>{token && <div className="token-result"><small>YOUR TOKEN</small><strong>{token.tokenNumber}</strong><span className="status-pill waiting">Waiting in queue</span></div>}</div>
        </section>
      ) : (
        <section className="management-page">
          <div className="page-heading"><div><span className="eyebrow">RESTAURANT CONTROL</span><h2>Queue management</h2></div><div className="heading-actions"><button className="secondary-button danger-button" onClick={resetQueue}>Reset queue</button><button className="secondary-button" onClick={() => loadQueue().catch((err: Error) => setError(err.message))}>Refresh queue</button></div></div>
          <div className="stat-grid"><div><span>Total generated</span><strong>{queue?.totalGenerated ?? '—'}</strong></div><div><span>Waiting customers</span><strong>{queue?.waitingCustomers ?? '—'}</strong></div><div><span>Completed</span><strong>{queue?.completedTokens ?? '—'}</strong></div><div><span>Now serving</span><strong>{queue?.currentCalledToken?.tokenNumber ?? '—'}</strong></div></div>
          <div className="management-grid">
            <div className="panel"><div className="panel-heading"><div><span className="eyebrow">LIVE QUEUE</span><h3>Tokens</h3></div><button className="primary-button compact" onClick={() => managementAction('/restaurant/queue/next', { method: 'POST' })}>Call next customer</button></div>{queue?.tokens.length ? <div className="token-list">{queue.tokens.map(item => <div className="token-row" key={item.id}><strong>{item.tokenNumber}</strong><span>{new Date(item.createdAt).toLocaleTimeString()}</span><span className={`status-pill ${item.status}`}>{item.status}</span>{item.status === 'called' && <button className="text-button" onClick={() => managementAction(`/restaurant/tokens/${item.id}/complete`, { method: 'PATCH' })}>Mark completed</button>}</div>)}</div> : <p className="empty-state">No tokens have been generated yet.</p>}</div>
            <div className="panel config-panel"><span className="eyebrow">RATE-LIMIT POLICY</span><h3>Token generation rules</h3>{config && <><label>Algorithm<select value={config.algorithm} onChange={e => setConfig({ ...config, algorithm: e.target.value as Algorithm })}><option value="fixed-window">Fixed Window Counter</option><option value="sliding-window">Sliding Window Counter</option><option value="token-bucket">Token Bucket</option></select></label>{config.algorithm === 'token-bucket' ? <><label>Bucket capacity<input type="number" min="1" value={config.capacity} onChange={e => updateNumber('capacity', Number(e.target.value))} /></label><label>Refill rate / second<input type="number" min="0.01" step="0.01" value={config.refillRate} onChange={e => updateNumber('refillRate', Number(e.target.value))} /></label></> : <><label>Request limit<input type="number" min="1" value={config.limit} onChange={e => updateNumber('limit', Number(e.target.value))} /></label><label>Window size / seconds<input type="number" min="0.1" step="0.1" value={config.windowSizeMs / 1000} onChange={e => updateNumber('windowSizeMs', Number(e.target.value) * 1000)} /></label></>}<button className="primary-button full" onClick={saveConfig} disabled={savingConfig}>{savingConfig ? 'Saving…' : 'Save configuration'}</button></>}</div>
          </div>
        </section>
      )}
      <footer>TableReady · A simple queue for a better dining experience</footer>
    </main>
  );
}

export default App;
