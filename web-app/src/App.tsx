import React, { useEffect, useState } from 'react';
import {
  ArrowRightLeft,
  Cpu,
  Database,
  LayoutDashboard,
  Lock,
  RotateCcw,
  Terminal,
} from 'lucide-react';
import { initDB, resetDB } from './db/database';
import { ArchitectureView } from './views/ArchitectureView';
import { ConcurrencyView } from './views/ConcurrencyView';
import { OverviewView } from './views/OverviewView';
import { PayrollTransferView } from './views/PayrollTransferView';
import { SqlExplorerView } from './views/SqlExplorerView';

type ActiveTab = 'overview' | 'sql' | 'payroll' | 'concurrency' | 'architecture';

interface NavTab {
  id: ActiveTab;
  label: string;
  icon: React.ReactNode;
}

const NAV_TABS: NavTab[] = [
  { id: 'overview', label: '1. HR & Accounts Overview', icon: <LayoutDashboard size={16} /> },
  { id: 'sql', label: '2. SQL Explorer (Lec 1–4)', icon: <Terminal size={16} /> },
  { id: 'payroll', label: '3. Payroll & ACID (Lec 7)', icon: <ArrowRightLeft size={16} /> },
  { id: 'concurrency', label: '4. Concurrency & Locks (Lec 8–11)', icon: <Lock size={16} /> },
  { id: 'architecture', label: '5. Oracle Arch & Big Data (Lec 5,6,12)', icon: <Cpu size={16} /> },
];

export function App(): React.ReactElement {
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [dbReady, setDbReady] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [dbVersion, setDbVersion] = useState(0);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    initDB()
      .then(() => {
        if (!cancelled) {
          setDbReady(true);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setDbError(err instanceof Error ? err.message : String(err));
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleResetDemoDb(): Promise<void> {
    setResetting(true);
    try {
      await resetDB();
      setDbVersion((prev) => prev + 1);
      setDbError(null);
    } catch (err: unknown) {
      setDbError(err instanceof Error ? err.message : String(err));
    } finally {
      setResetting(false);
    }
  }

  function handleDatabaseMutated(): void {
    setDbVersion((prev) => prev + 1);
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header__inner">
          <div className="brand">
            <div className="brand__icon">
              <Database size={22} />
            </div>
            <div>
              <h1 className="brand__title">Smart HR &amp; Payroll Transfer System</h1>
              <p className="brand__subtitle">
                Database II (Oracle SQL, ACID Transactions, Concurrency &amp; Big Data)
              </p>
            </div>
          </div>

          <div className="header-actions">
            <span className="offline-pill" title="Runs locally in browser via sql-wasm.wasm">
              <span className="offline-dot" />
              SQLite WASM • Offline Ready
            </span>
            <button
              type="button"
              className="btn btn--ghost-light"
              onClick={handleResetDemoDb}
              disabled={!dbReady || resetting}
            >
              <RotateCcw size={15} />
              {resetting ? 'Resetting...' : 'Reset Demo DB'}
            </button>
          </div>
        </div>
      </header>

      <nav className="tab-nav" aria-label="Course Modules">
        <div className="tab-nav__inner">
          {NAV_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`tab-btn ${activeTab === tab.id ? 'is-active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </nav>

      <main className="app-main">
        {dbError ? (
          <div className="alert alert--error">
            <strong>Database Initialization Error:</strong> {dbError}
          </div>
        ) : !dbReady ? (
          <div className="card" style={{ textAlign: 'center', padding: 40 }}>
            Loading local SQLite WASM engine...
          </div>
        ) : (
          <>
            {activeTab === 'overview' && <OverviewView dbVersion={dbVersion} />}
            {activeTab === 'sql' && <SqlExplorerView dbVersion={dbVersion} />}
            {activeTab === 'payroll' && (
              <PayrollTransferView
                dbVersion={dbVersion}
                onDatabaseMutated={handleDatabaseMutated}
              />
            )}
            {activeTab === 'concurrency' && <ConcurrencyView />}
            {activeTab === 'architecture' && <ArchitectureView />}
          </>
        )}
      </main>

      <footer className="app-footer">
        Smart HR &amp; Payroll Transfer System • Computer Engineering — Database II Project • 100%
        Offline Browser Engine + Authentic Oracle SQL Scripts
      </footer>
    </div>
  );
}

export default App;
