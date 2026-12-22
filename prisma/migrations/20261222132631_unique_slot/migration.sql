CREATE UNIQUE INDEX "unique_active_slot" ON "Booking" ("turfId", "date", "startHour") WHERE "status" <> 'CANCELLED';
