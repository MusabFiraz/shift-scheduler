BEGIN;

-- A schedule belongs to the business, not to one manager
ALTER TABLE schedules DROP COLUMN manager_id;

-- One schedule per business per week
ALTER TABLE schedules
    ADD CONSTRAINT schedules_business_week_unique UNIQUE (business_id, week_start);

COMMIT;