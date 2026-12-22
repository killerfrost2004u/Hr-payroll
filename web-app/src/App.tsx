import React, { useEffect, useState } from 'react';
import { ArrowRightLeft, BarChart3, Building2, RotateCcw, Users } from 'lucide-react';
import { initDB, resetDB } from './db/database';
import { EmployeesView } from './views/EmployeesView';
import { PayrollTransferView } from './views/PayrollTransferView';
import { ReportsView } from './views/ReportsView';

type ActiveTab = 'employees' | 'reports' | 'payroll';

const NAV_TABS: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
  { id: 'employees', label: 'Employees', icon: <Users size={16} /> },
  { id: 'reports', label: 'Reports', icon: <BarChart3 size={16} /> },
  { id: 'payroll', label: 'Payroll Transfer', icon: <ArrowRightLeft size={16} /> },
];

export function App(): React.ReactElement {
  const [activeTab, setActiveTab] = useState<ActiveTab>('employees');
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

  async function handleResetData(): Promise<void> {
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
              <Building2 size={20} />
            </div>
            <h1 className="brand__title">Smart HR &amp; Payroll</h1>
          </div>

          <button
            type="button"
            className="btn btn--ghost-light"
            onClick={handleResetData}
            disabled={!dbReady || resetting}
          >
            <RotateCcw size={15} />
            {resetting ? 'Resetting...' : 'Reset Data'}
          </button>
        </div>
      </header>

      <nav className="tab-nav" aria-label="Main Navigation">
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
            <strong>Error:</strong> {dbError}
          </div>
        ) : !dbReady ? (
          <div className="card" style={{ textAlign: 'center', padding: 40 }}>
            Initializing application...
          </div>
        ) : (
          <>
            {activeTab === 'employees' && <EmployeesView dbVersion={dbVersion} />}
            {activeTab === 'reports' && <ReportsView dbVersion={dbVersion} />}
            {activeTab === 'payroll' && (
              <PayrollTransferView
                dbVersion={dbVersion}
                onDatabaseMutated={handleDatabaseMutated}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default App;
