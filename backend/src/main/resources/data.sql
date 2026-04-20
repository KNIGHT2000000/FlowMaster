-- Simulate a banking batch pipeline with real-world job names
INSERT INTO job (name, description, cron_expression, status, command, job_group, owner, retry_count, max_retries, priority, active)
VALUES
('DB2_EXTRACT',     'Extract transactions from DB2 mainframe',    '0 0 1 * * ?', 'IDLE', 'DSNUPROC EXTRACT --DB=PROD_DB2',     'BANKING_ETL', 'etl-team',    0, 3, 10, true),
('VSAM_LOAD',       'Load raw data into VSAM dataset',            '0 15 1 * * ?','IDLE', 'IDCAMS REPRO INFILE=EXTRACT.DAT',    'BANKING_ETL', 'etl-team',    0, 3,  9, true),
('DATA_VALIDATE',   'Validate transaction records for compliance', '0 30 1 * * ?','IDLE', 'VALIDATE_PGM --rules=BASEL3.xml',    'BANKING_ETL', 'risk-team',   0, 2,  8, true),
('FRAUD_SCORE',     'Run ML fraud scoring model on transactions', '0 45 1 * * ?', 'IDLE', 'FRAUD_ENGINE --model=v3.2 --threshold=0.87', 'RISK',  'ai-team',    0, 3,  7, true),
('ACCOUNT_UPDATE',  'Apply validated transactions to accounts',   '0 0 2 * * ?', 'IDLE', 'ACCOUNT_PROC --mode=BATCH --commit=Y','BANKING_CORE','core-team',   0, 3,  8, true),
('REPORT_GENERATE', 'Generate regulatory reports (Basel III)',    '0 30 2 * * ?', 'IDLE', 'REPORT_GEN --template=BASEL3 --out=PDF', 'REPORTING', 'report-team', 0, 2, 6, true),
('ARCHIVE_DATA',    'Archive processed records to tape/cloud',    '0 0 3 * * ?', 'IDLE', 'ARCHIVE_PGM --dest=S3://prod-archive', 'ARCHIVAL',  'ops-team',    0, 2,  5, true),
('NOTIFY_COMPLETE', 'Send completion alerts to business teams',   '0 30 3 * * ?', 'IDLE', 'NOTIFY --channel=EMAIL,SLACK',        'REPORTING', 'ops-team',    0, 1,  4, true);

-- Dependencies
INSERT INTO job_dependencies (job_id, dependency_name)
SELECT id, 'DB2_EXTRACT'     FROM job WHERE name='VSAM_LOAD';
INSERT INTO job_dependencies (job_id, dependency_name)
SELECT id, 'VSAM_LOAD'       FROM job WHERE name='DATA_VALIDATE';
INSERT INTO job_dependencies (job_id, dependency_name)
SELECT id, 'DATA_VALIDATE'   FROM job WHERE name='FRAUD_SCORE';
INSERT INTO job_dependencies (job_id, dependency_name)
SELECT id, 'DATA_VALIDATE'   FROM job WHERE name='ACCOUNT_UPDATE';
INSERT INTO job_dependencies (job_id, dependency_name)
SELECT id, 'FRAUD_SCORE'     FROM job WHERE name='ACCOUNT_UPDATE';
INSERT INTO job_dependencies (job_id, dependency_name)
SELECT id, 'ACCOUNT_UPDATE'  FROM job WHERE name='REPORT_GENERATE';
INSERT INTO job_dependencies (job_id, dependency_name)
SELECT id, 'ACCOUNT_UPDATE'  FROM job WHERE name='ARCHIVE_DATA';
INSERT INTO job_dependencies (job_id, dependency_name)
SELECT id, 'REPORT_GENERATE' FROM job WHERE name='NOTIFY_COMPLETE';
INSERT INTO job_dependencies (job_id, dependency_name)
SELECT id, 'ARCHIVE_DATA'    FROM job WHERE name='NOTIFY_COMPLETE';
