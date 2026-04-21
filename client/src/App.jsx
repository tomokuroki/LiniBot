import React, { useState, useEffect, useRef } from 'react';

const App = () => {
  const [stats, setStats] = useState(null);
  const [command, setCommand] = useState('');
  const [guiText, setGuiText] = useState('');
  const [terminalOutput, setTerminalOutput] = useState([]);
  const [loading, setLoading] = useState(false);
  
  const terminalRef = useRef(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const initData = window.Telegram?.WebApp?.initData;
        if (!initData) return;

        const response = await fetch('/api/stats', {
          headers: {
            'x-telegram-init-data': initData
          }
        });
        
        if (response.status === 403) {
          return;
        }

        const data = await response.json();
        setStats(data);
      } catch (err) {
        console.error('Ошибка получения статистики', err);
      }
    };

    const tg = window.Telegram?.WebApp;
    if (tg) {
      tg.ready();
      tg.expand();
      setTimeout(fetchStats, 500);
      const interval = setInterval(fetchStats, 5000);
      return () => clearInterval(interval);
    }
  }, []);

  const handleCommandExec = async (e) => {
    e.preventDefault();
    if (!command) return;
    setLoading(true);
    try {
      const response = await fetch('/api/exec', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-telegram-init-data': window.Telegram?.WebApp?.initData || ''
        },
        body: JSON.stringify({ command })
      });
      const data = await response.json();
      setTerminalOutput(prev => [...prev, `> ${command}`, data.stdout || data.stderr || 'Command executed (no output).']);
      setCommand('');
      setTimeout(() => {
        if (terminalRef.current) terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
      }, 100);
    } catch (err) {
      setTerminalOutput(prev => [...prev, `Error: ${err.message}`]);
    }
    setLoading(false);
  };

  const sendGuiMsg = async () => {
    if (!guiText) return;
    setLoading(true);
    try {
      const response = await fetch('/api/gui-msg', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-telegram-init-data': window.Telegram?.WebApp?.initData || ''
        },
        body: JSON.stringify({ text: guiText })
      });
      const data = await response.json();
      if (data.success) {
        setTerminalOutput(prev => [...prev, `✨ C++ GUI: Message "${guiText}" sent to screen.`]);
        setGuiText('');
        window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success');
      } else {
        setTerminalOutput(prev => [...prev, `❌ GUI Error: ${data.error}`]);
      }
    } catch (err) {
      setTerminalOutput(prev => [...prev, `Error: ${err.message}`]);
    }
    setLoading(false);
  };

  const launchApp = async (appName) => {
    try {
      await fetch('/api/launch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-telegram-init-data': window.Telegram?.WebApp?.initData || ''
        },
        body: JSON.stringify({ app: appName })
      });
      window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success');
    } catch (err) {
      console.error('Launch error');
    }
  };

  return (
    <div className="app-container">
      <header className="header">
        <h1>KERNEL / OS v1.0</h1>
        <div className="badge">Secured</div>
      </header>

      <section className="stats-grid">
        <div className="card">
          <h3>CPU Usage</h3>
          <div className="value">{stats ? `${stats.cpu}%` : '---'}</div>
        </div>
        <div className="card">
          <h3>Memory</h3>
          <div className="value">{stats ? `${(stats.memory.used / 1024).toFixed(1)} GB` : '---'}</div>
        </div>
      </section>

      <h2 className="section-title">Quick Launch</h2>
      <div className="app-launcher">
        <div className="app-icon" onClick={() => launchApp('firefox')}>
          🌐 <span>Firefox</span>
        </div>
        <div className="app-icon" onClick={() => launchApp('code')}>
          💻 <span>VS Code</span>
        </div>
        <div className="app-icon" onClick={() => launchApp('terminal')}>
          ⌨️ <span>Console</span>
        </div>
        <div className="app-icon" onClick={() => launchApp('vlc')}>
          🎬 <span>VLC</span>
        </div>
      </div>

      <h2 className="section-title">C++ GUI Broadcast</h2>
      <div className="control-panel" style={{ marginBottom: '24px' }}>
        <div className="input-group">
          <input 
            type="text" 
            placeholder="Text for GUI (C++)..." 
            value={guiText}
            onChange={(e) => setGuiText(e.target.value)}
          />
          <button onClick={sendGuiMsg} disabled={loading} style={{ background: 'var(--accent)', color: 'white' }}>
            Send
          </button>
        </div>
      </div>

      <h2 className="section-title">Terminal Console</h2>
      <div className="control-panel">
        <form onSubmit={handleCommandExec} className="input-group">
          <input 
            type="text" 
            placeholder="Enter command..." 
            value={command}
            onChange={(e) => setCommand(e.target.value)}
          />
          <button type="submit" disabled={loading}>Run</button>
        </form>
        <div className="terminal" ref={terminalRef}>
          {terminalOutput.map((line, i) => (
            <div key={i} style={{ whiteSpace: 'pre-wrap', marginBottom: '4px' }}>
              {line}
            </div>
          ))}
          {loading && <div className="loading">Executing...</div>}
        </div>
      </div>

      <footer style={{ marginTop: 'auto', padding: '20px 0', textAlign: 'center', opacity: 0.3, fontSize: '0.7rem' }}>
        SYSTEM ACTIVE // AUTHORIZED USERS ONLY
      </footer>
    </div>
  );
};

export default App;
