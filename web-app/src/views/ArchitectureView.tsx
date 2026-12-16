import React from 'react';
import { Cpu, HardDrive, Layers } from 'lucide-react';

/**
 * Tab 5: Lectures 5, 6 & 12 — Oracle Architecture, Storage & Big Data Analytics.
 * Visually maps course theory directly onto the Smart HR & Payroll Transfer System.
 */
export const ArchitectureView: React.FC = () => {
  return (
    <div className="section-stack">
      {/* Lecture 5: Oracle Instance Memory & Background Processes */}
      <section className="card">
        <div className="card__header">
          <div>
            <h2 className="card__title">
              <Cpu size={18} /> Lecture 5: Oracle Instance (SGA / PGA) &amp; Payroll COMMIT Trace
            </h2>
            <p className="card__subtitle">
              What happens inside Oracle memory and background processes when HR clicks{' '}
              <code>COMMIT</code> on a salary transfer.
            </p>
          </div>
        </div>

        <div className="arch-grid" style={{ marginBottom: 14 }}>
          <div className="arch-box arch-box--navy">
            <h3 className="arch-box__title">Shared Pool (SGA)</h3>
            <p className="arch-box__desc">
              <strong>Library Cache</strong> caches parsed execution plans for repeated payroll{' '}
              <code>UPDATE bank_accounts</code> statements; <strong>Data Dictionary Cache</strong>{' '}
              validates table &amp; constraint metadata (<code>chk_acc_bal</code>).
            </p>
          </div>
          <div className="arch-box arch-box--navy">
            <h3 className="arch-box__title">Database Buffer Cache (SGA)</h3>
            <p className="arch-box__desc">
              Holds data blocks read from disk. Treasury &amp; employee account blocks become{' '}
              <em>dirty buffers</em> upon <code>UPDATE</code> until written by <strong>DBWn</strong>.
            </p>
          </div>
          <div className="arch-box arch-box--amber">
            <h3 className="arch-box__title">Redo Log Buffer + LGWR</h3>
            <p className="arch-box__desc">
              Records every byte change sequentially. On <code>COMMIT</code>, <strong>LGWR</strong>{' '}
              flushes redo entries to disk <em>immediately</em> (Write-Ahead Logging) so Durability
              is guaranteed even if power fails!
            </p>
          </div>
          <div className="arch-box arch-box--emerald">
            <h3 className="arch-box__title">PGA + Background Processes</h3>
            <p className="arch-box__desc">
              <strong>PGA</strong> is private per server session (handles <code>ORDER BY</code>{' '}
              sorts &amp; hash joins). <strong>CKPT</strong> updates headers, <strong>SMON</strong>{' '}
              recovers after crashes, and <strong>PMON</strong> cleans dead sessions &amp; releases
              locks.
            </p>
          </div>
        </div>
      </section>

      {/* Lecture 6: Logical vs Physical Storage */}
      <section className="card">
        <div className="card__header">
          <div>
            <h2 className="card__title">
              <HardDrive size={18} /> Lecture 6: Oracle Logical vs. Physical Storage Hierarchy
            </h2>
            <p className="card__subtitle">
              How logical HR tables map onto physical OS files on disk.
            </p>
          </div>
        </div>

        <div className="hierarchy-chain" style={{ marginBottom: 16 }}>
          <div className="hierarchy-node">Database (HR_PAYROLL_DB)</div>
          <span className="hierarchy-arrow">-&gt;</span>
          <div className="hierarchy-node">Tablespace (HR_DATA_TS)</div>
          <span className="hierarchy-arrow">-&gt;</span>
          <div className="hierarchy-node">Segment (EMPLOYEES / BANK_ACCOUNTS)</div>
          <span className="hierarchy-arrow">-&gt;</span>
          <div className="hierarchy-node">Extent (Contiguous Blocks)</div>
          <span className="hierarchy-arrow">-&gt;</span>
          <div className="hierarchy-node">Data Block (8 KB I/O Unit)</div>
        </div>

        <div className="arch-grid">
          <div className="arch-box">
            <h3 className="arch-box__title">Datafiles (*.dbf)</h3>
            <p className="arch-box__desc">
              Physical OS files backing tablespaces (e.g., <code>hr_data01.dbf</code> stores
              employees &amp; accounts; <code>undotbs01.dbf</code> stores old images for MVCC &amp;{' '}
              <code>ROLLBACK</code>).
            </p>
          </div>
          <div className="arch-box">
            <h3 className="arch-box__title">Online Redo Log Files (*.log)</h3>
            <p className="arch-box__desc">
              Circular multiplexed log groups written by <code>LGWR</code> to replay committed
              payroll transfers during instance recovery.
            </p>
          </div>
          <div className="arch-box">
            <h3 className="arch-box__title">Control Files (*.ctl)</h3>
            <p className="arch-box__desc">
              Small binary metadata file storing DB name, SCN checkpoints, and exact paths of all
              datafiles and redo logs.
            </p>
          </div>
        </div>
      </section>

      {/* Lecture 12: Big Data 4Vs & Hadoop MapReduce */}
      <section className="card">
        <div className="card__header">
          <div>
            <h2 className="card__title">
              <Layers size={18} /> Lecture 12: Big Data (4Vs) &amp; Hadoop MapReduce for Enterprise Payroll
            </h2>
            <p className="card__subtitle">
              Why multi-year global payroll audit logs outgrow a single RDBMS and how Hadoop HDFS +
              MapReduce aggregate them.
            </p>
          </div>
        </div>

        <div className="arch-grid" style={{ marginBottom: 16 }}>
          <div className="arch-box arch-box--navy">
            <h3 className="arch-box__title">Volume</h3>
            <p className="arch-box__desc">
              Millions of historical payroll slips, attendance logs, and bank ledger rows across
              years (Terabytes / Petabytes).
            </p>
          </div>
          <div className="arch-box arch-box--emerald">
            <h3 className="arch-box__title">Velocity</h3>
            <p className="arch-box__desc">
              End-of-month batch bursts &amp; real-time biometric check-ins streaming concurrently.
            </p>
          </div>
          <div className="arch-box arch-box--amber">
            <h3 className="arch-box__title">Variety</h3>
            <p className="arch-box__desc">
              Structured Oracle tables + semi-structured JSON bank webhooks + unstructured PDF
              signed contracts.
            </p>
          </div>
          <div className="arch-box">
            <h3 className="arch-box__title">Veracity</h3>
            <p className="arch-box__desc">
              Data trust &amp; audit accuracy — duplicate transfers, missing tax codes, and currency
              reconciliation.
            </p>
          </div>
        </div>

        <div className="arch-box" style={{ background: '#0f172a', color: '#e2e8f0', borderColor: '#334155' }}>
          <h3 className="arch-box__title" style={{ color: '#93c5fd' }}>
            Hadoop HDFS + MapReduce Pipeline: Total Annual Payroll per Department
          </h3>
          <p className="arch-box__desc" style={{ color: '#cbd5e1', fontFamily: 'Consolas, monospace' }}>
            <strong>1. HDFS Split (128 MB blocks, 3x replication):</strong> DataNodes store partitioned{' '}
            <code>payroll_transfers</code> logs.
            <br />
            <strong>2. Map(line):</strong> Emits{' '}
            <code>(dept_name, transfer_amount)</code> &rarr; e.g., <code>(&quot;Engineering&quot;, 16500)</code>
            <br />
            <strong>3. Shuffle &amp; Sort:</strong> Groups values by key &rarr;{' '}
            <code>(&quot;Engineering&quot;, [21000, 16500, 15000, ...])</code>
            <br />
            <strong>4. Reduce(dept_name, amounts[]):</strong> Sums array &rarr;{' '}
            <code>(&quot;Engineering&quot;, 52500)</code> written back to HDFS.
          </p>
        </div>
      </section>
    </div>
  );
};
