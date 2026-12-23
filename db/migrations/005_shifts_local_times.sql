BEGIN;

-- Nothing is built on shifts yet, so clear any test rows
DELETE FROM shifts;

-- Replace the timestamps with local date + local times
ALTER TABLE shifts DROP COLUMN start_time;
ALTER TABLE shifts DROP COLUMN end_time;

ALTER TABLE shifts ADD COLUMN shift_date DATE NOT NULL;
ALTER TABLE shifts ADD COLUMN start_time TIME NOT NULL;
ALTER TABLE shifts ADD COLUMN end_time   TIME NOT NULL;

-- YOUR LINE: end_time must be after start_time
ALTER TABLE shifts
    ADD CONSTRAINT shifts_end_after_start CHECK (end_time > start_time);

-- The week view will filter by business and date, so index it
CREATE INDEX idx_shifts_business_date ON shifts(business_id, shift_date);

COMMIT;