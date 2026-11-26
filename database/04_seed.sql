
-- MedAlert v3  |  FILE 4 of 5: SEED (demo data)   [PostgreSQL]
-- 
-- Exactly the same demo data as the MySQL version (15 medicines, 4
-- suppliers, 9 categories, default admin, settings, 5 sample bills).
-- DATES ARE RELATIVE TO "TODAY" (CURRENT_DATE +/- days), so there are
-- always some expired / expiring medicines to demonstrate the alerts.
--   DATE_ADD(CURDATE(), INTERVAL -700 DAY) -> CURRENT_DATE - 700
--   DATE_ADD(NOW(), INTERVAL -12 DAY)      -> NOW() - INTERVAL '12 days'
--   DATE_FORMAT(x, '%Y%m%d')               -> TO_CHAR(x, 'YYYYMMDD')

-- Default login:   admin@smartpharmacy.com   /   admin123


-- ---------- suppliers (same 4 as v2) ----------
INSERT INTO suppliers (supplier_name, phone) VALUES
    ('HealthPlus Distributors', '01700-000001'),
    ('MediSource Ltd',          '01800-000002'),
    ('PharmaCare Supply',       '01900-000003'),
    ('CityMed Wholesale',       '01600-000004');   -- supplies nothing yet (LEFT JOIN demo)

 ---- categories (same list + order as the React app) -----
INSERT INTO categories (category_name) VALUES
    ('Antibiotic'), ('Painkiller'), ('Vitamin'), ('Antacid'), ('Antiseptic'),
    ('Cardiac'), ('Cold & Flu'), ('Diabetes'), ('Other');

-- ---------- default admin account (bcrypt hash of "admin123") ----------
INSERT INTO users (username, full_name, email, role, password_hash, is_default) VALUES
    ('admin', 'admin', 'admin@smartpharmacy.com', 'ADMIN',
     '$2a$10$.f2lWzzjypPJ4evsd0MjnONoNjdH6p15QqT/vd45ismweA0eeffn2', 1);

-- ---------- settings: shop rules + security options ----------
INSERT INTO settings (setting_key, setting_value) VALUES
    ('pharmacy_name',   'Smart Pharmacy'),
    ('tagline',         'Inventory & Expiry Alert System'),
    ('gst_rate',        '18'),
    ('low_stock_limit', '20'),
    ('expiry_days',     '30'),
    ('footer1',         'Thank You! Visit Again.'),
    ('footer2',         'Smart Pharmacy — Your Health, Our Priority'),
    ('session_timeout', '30'),
    ('min_length',      '8'),
    ('require_number',  '1'),
    ('require_upper',   '0'),
    ('require_symbol',  '0'),
    ('max_attempts',    '5'),
    ('lock_minutes',    '5');

-- ---------- medicines ----------
-- Columns: code, name, category, company, batch, mfg, expiry, buy, sell, stock, rack, supplier
-- Negative days = in the past.  Stock numbers for medicines used in the
-- sample bills below are HIGHER than the final value, because the
-- after_sale_insert trigger deducts the sold quantity (so the final stock
-- matches the old demo data exactly).
INSERT INTO medicines
    (code, name, category_id, company, batch_no, mfg_date, expiry_date,
     buy_price, sell_price, stock_quantity, rack, supplier_id)
VALUES
 ('MED001','Amoxicillin 500mg',        1,'Sun Pharma',    'BAT001', CURRENT_DATE - 700, CURRENT_DATE -  20,  45,   75, 150,'A1',1),
 ('MED002','Paracetamol 650mg',        2,'Cipla Ltd',     'BAT002', CURRENT_DATE - 500, CURRENT_DATE - 100,  12,   20,   8,'A2',1),
 ('MED003','Vitamin C 500mg',          3,'Himalaya Drug', 'BAT003', CURRENT_DATE - 400, CURRENT_DATE + 250,  30,   55, 205,'B1',2),
 ('MED004','Omeprazole 20mg',          4,'Dr. Reddy',     'BAT004', CURRENT_DATE - 300, CURRENT_DATE +  25,  25,   45,   3,'B2',2),
 ('MED005','Dettol Antiseptic 100ml',  5,'Reckitt',       'BAT005', CURRENT_DATE - 900, CURRENT_DATE - 600,  80,  120,  50,'C1',3),
 ('MED006','Cetirizine 10mg',          7,'Sun Pharma',    'BAT006', CURRENT_DATE - 600, CURRENT_DATE +  10,   8,   15, 183,'C2',1),
 ('MED007','Metformin 500mg',          8,'Lupin Pharma',  'BAT007', CURRENT_DATE - 800, CURRENT_DATE - 200,  18,   32, 120,'D1',3),
 ('MED008','Atenolol 50mg',            6,'Cipla Ltd',     'BAT008', CURRENT_DATE - 700, CURRENT_DATE - 300,  22,   40,   0,'D2',3),
 ('MED009','Azithromycin 250mg',       1,'Zydus Cadila',  'BAT009', CURRENT_DATE - 650, CURRENT_DATE + 200,  55,   95,  77,'A3',1),
 ('MED010','Ibuprofen 400mg',          2,'Abbott India',  'BAT010', CURRENT_DATE - 450, CURRENT_DATE + 300,  15,   28,  95,'A4',1),
 ('MED011','Calcium 500mg',            3,'Pfizer India',  'BAT011', CURRENT_DATE - 350, CURRENT_DATE + 400,  40,   70, 101,'B3',2),
 ('MED012','Pantoprazole 40mg',        4,'GSK Pharma',    'BAT012', CURRENT_DATE - 500, CURRENT_DATE + 120,  35,   60,  69,'B4',2),
 ('MED013','Betadine Solution',        5,'Win-Medicare',  'BAT013', CURRENT_DATE - 750, CURRENT_DATE +  90,  90,  145,  31,'C3',3),
 ('MED014','Insulin Glargine 3ml',     8,'Novo Nordisk',  'BAT014', CURRENT_DATE - 420, CURRENT_DATE + 500, 850, 1200,  16,'E1',3),
 ('MED015','Amlodipine 5mg',           6,'Torrent Pharma','BAT015', CURRENT_DATE - 300, CURRENT_DATE + 600,  12,   22, 188,'D3',3);

-- ---------- 5 sample bills (today, and 12 / 40 / 70 / 100 days ago) ----------
-- Totals start at 0; they are calculated from the sales rows further down.
INSERT INTO bills (bill_no, customer_name, user_id, created_at) VALUES
 ('PH-' || TO_CHAR(NOW(),                           'YYYYMMDD') || '-0001', 'Rahim',  1, NOW()),
 ('PH-' || TO_CHAR(NOW() - INTERVAL '12 days',      'YYYYMMDD') || '-0001', '',       1, NOW() - INTERVAL '12 days'),
 ('PH-' || TO_CHAR(NOW() - INTERVAL '40 days',      'YYYYMMDD') || '-0001', 'Karim',  1, NOW() - INTERVAL '40 days'),
 ('PH-' || TO_CHAR(NOW() - INTERVAL '70 days',      'YYYYMMDD') || '-0001', '',       1, NOW() - INTERVAL '70 days'),
 ('PH-' || TO_CHAR(NOW() - INTERVAL '100 days',     'YYYYMMDD') || '-0001', 'Salma',  1, NOW() - INTERVAL '100 days');

-- ---------- sale rows (medicine_id 1..15 = MED001..MED015) ----------
-- unit_price / unit_cost are NOT given: the BEFORE trigger copies them from
-- the medicine, and the AFTER trigger deducts the stock.  This is exactly the
-- same path the Express API uses when you press "Generate Bill".
INSERT INTO sales (bill_id, medicine_id, quantity, sold_at) VALUES
 (1,  3, 2, NOW()),                              -- Vitamin C x2
 (1,  6, 3, NOW()),                              -- Cetirizine x3
 (2, 10, 5, NOW() - INTERVAL '12 days'),         -- Ibuprofen x5
 (2, 11, 2, NOW() - INTERVAL '12 days'),         -- Calcium x2
 (3,  9, 2, NOW() - INTERVAL '40 days'),         -- Azithromycin x2
 (3, 14, 1, NOW() - INTERVAL '40 days'),         -- Insulin x1
 (4, 12, 4, NOW() - INTERVAL '70 days'),         -- Pantoprazole x4
 (4, 15,10, NOW() - INTERVAL '70 days'),         -- Amlodipine x10
 (5, 13, 1, NOW() - INTERVAL '100 days'),        -- Betadine x1
 (5,  3, 3, NOW() - INTERVAL '100 days');        -- Vitamin C x3

-- ---------- fill in bill totals (a correlated subquery per bill) ----------
UPDATE bills b
   SET subtotal = (SELECT SUM(s.quantity * s.unit_price)
                     FROM sales s
                    WHERE s.bill_id = b.bill_id);

-- GST % comes from the settings table (nested query); same rounding as the app
UPDATE bills
   SET gst_amount   = ROUND(subtotal * (SELECT CAST(setting_value AS DECIMAL(5,2))
                                          FROM settings
                                         WHERE setting_key = 'gst_rate') / 100, 2),
       total_amount = 0;

UPDATE bills SET total_amount = subtotal + gst_amount;
