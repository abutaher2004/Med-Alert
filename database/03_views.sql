
-- MedAlert v3  |  FILE 3 of 5: VIEWS (saved SELECT queries)   [PostgreSQL]
-- Same 5 views, same columns. Only the date functions changed:
--   DATEDIFF(a, CURDATE())                -> (a - CURRENT_DATE)
--   DATE_ADD(CURDATE(), INTERVAL n DAY)   -> CURRENT_DATE + n


-- 3a. stock_alerts (v2): low / out-of-stock messages + who to order from
--     NEARING = within 20% above the reorder level
--     NEW: soft-deleted medicines are ignored.

CREATE OR REPLACE VIEW stock_alerts AS
SELECT
    m.medicine_id,
    m.code,
    m.name,
    m.stock_quantity,
    m.reorder_level,
    s.supplier_name,
    s.phone AS supplier_phone,
    CASE
        WHEN m.stock_quantity = 0                      THEN 'OUT OF STOCK - order immediately'
        WHEN m.stock_quantity <= m.reorder_level       THEN 'LOW STOCK - order now'
        WHEN m.stock_quantity <= m.reorder_level * 1.2 THEN 'NEARING REORDER LEVEL'
    END AS alert_message
FROM medicines m
LEFT JOIN suppliers s ON m.supplier_id = s.supplier_id
WHERE m.is_deleted = 0
  AND m.stock_quantity <= m.reorder_level * 1.2;


-- 3b. expiry_alerts (NEW): expired medicines + ones expiring soon.
--     The "soon" window (30 days) is read from the settings table with a
--     nested query, so changing the setting changes the alerts.

CREATE OR REPLACE VIEW expiry_alerts AS
SELECT
    m.medicine_id,
    m.code,
    m.name,
    m.batch_no,
    m.expiry_date,
    (m.expiry_date - CURRENT_DATE) AS days_left,
    m.stock_quantity,
    CASE
        WHEN m.expiry_date < CURRENT_DATE THEN 'EXPIRED - remove from shelf'
        ELSE 'EXPIRING SOON'
    END AS alert_message
FROM medicines m
WHERE m.is_deleted = 0
  AND m.expiry_date <= CURRENT_DATE
        + (SELECT CAST(setting_value AS INTEGER)
             FROM settings
            WHERE setting_key = 'expiry_days');


-- 3c. sales_report (v2): JOIN of sales + medicines + suppliers
--     NEW: also joins bills so each row shows its bill number.

CREATE OR REPLACE VIEW sales_report AS
SELECT
    sa.sale_id,
    b.bill_no,
    m.name AS medicine,
    sa.quantity,
    sa.unit_price,
    sa.quantity * sa.unit_price AS line_total,
    sa.sold_at,
    su.supplier_name
FROM sales sa
JOIN medicines m         ON sa.medicine_id = m.medicine_id
LEFT JOIN bills b        ON sa.bill_id     = b.bill_id
LEFT JOIN suppliers su   ON m.supplier_id  = su.supplier_id;


-- 3d. sales_summary (v2): LEFT JOIN + GROUP BY, keeps zero-sale medicines

CREATE OR REPLACE VIEW sales_summary AS
SELECT
    m.medicine_id,
    m.name,
    COUNT(sa.sale_id)             AS number_of_sales,
    COALESCE(SUM(sa.quantity), 0) AS total_sold
FROM medicines m
LEFT JOIN sales sa ON m.medicine_id = sa.medicine_id
WHERE m.is_deleted = 0
GROUP BY m.medicine_id, m.name;

-- 3e. never_sold (v2): nested query (NOT IN subquery) inside a view

CREATE OR REPLACE VIEW never_sold AS
SELECT medicine_id, name, stock_quantity
FROM medicines
WHERE is_deleted = 0
  AND medicine_id NOT IN (SELECT medicine_id FROM sales);
