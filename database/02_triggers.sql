
-- MedAlert v3  |  FILE 2 of 5: TRIGGERS   [PostgreSQL]

-- Same two triggers, same rules, same error messages as the MySQL version.
--
-- PostgreSQL difference: a trigger is written as a FUNCTION (language
-- plpgsql) plus a CREATE TRIGGER that calls it.
--   SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = '...'
--     ->  RAISE EXCEPTION '...' USING ERRCODE = '45000'
-- The Express backend catches code "45000" and shows the message.


DROP TRIGGER IF EXISTS before_sale_insert ON sales;
DROP TRIGGER IF EXISTS after_sale_insert  ON sales;

-- BEFORE a sale row is inserted: validate it and fill in the prices

CREATE OR REPLACE FUNCTION fn_before_sale_insert() RETURNS trigger AS $$
DECLARE
    v_name    VARCHAR(100);
    v_stock   INT;
    v_expiry  DATE;
    v_deleted SMALLINT;
    v_sell    DECIMAL(10,2);
    v_buy     DECIMAL(10,2);
    v_msg     VARCHAR(200);
BEGIN
    -- Look up the medicine being sold
    SELECT name, stock_quantity, expiry_date, is_deleted, sell_price, buy_price
      INTO v_name, v_stock, v_expiry, v_deleted, v_sell, v_buy
      FROM medicines
     WHERE medicine_id = NEW.medicine_id;

    -- Rule 1: medicine must exist and not be deleted
    IF v_name IS NULL OR v_deleted = 1 THEN
        RAISE EXCEPTION 'Medicine not found' USING ERRCODE = '45000';
    END IF;

    -- Rule 2 (NEW): expired medicine can never be sold
    IF v_expiry < CURRENT_DATE THEN
        v_msg := CONCAT(v_name, ' is expired and cannot be sold');
        RAISE EXCEPTION '%', v_msg USING ERRCODE = '45000';
    END IF;

    -- Rule 3 (from v2): cannot sell more than what is in stock
    IF v_stock < NEW.quantity THEN
        v_msg := CONCAT('Not enough stock for ', v_name, '. Only ', v_stock, ' left');
        RAISE EXCEPTION '%', v_msg USING ERRCODE = '45000';
    END IF;

    -- Copy today's prices onto the sale row (unless the caller set them)
    NEW.unit_price := COALESCE(NEW.unit_price, v_sell);
    NEW.unit_cost  := COALESCE(NEW.unit_cost,  v_buy);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER before_sale_insert
BEFORE INSERT ON sales
FOR EACH ROW
EXECUTE FUNCTION fn_before_sale_insert();

-- AFTER a sale row is inserted: take the quantity out of stock (v2)

CREATE OR REPLACE FUNCTION fn_after_sale_insert() RETURNS trigger AS $$
BEGIN
    UPDATE medicines
       SET stock_quantity = stock_quantity - NEW.quantity
     WHERE medicine_id = NEW.medicine_id;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER after_sale_insert
AFTER INSERT ON sales
FOR EACH ROW
EXECUTE FUNCTION fn_after_sale_insert();
