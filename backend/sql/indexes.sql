-- Indexes for rets_property. The dump's active_check column has a zero-date default,
-- which MySQL 8's default sql_mode rejects when a table is altered, so relax it for this session.
SET SESSION sql_mode = '';

CREATE INDEX idx_price ON rets_property (L_SystemPrice);
CREATE INDEX idx_beds ON rets_property (L_Keyword2);
CREATE INDEX idx_baths ON rets_property (LM_Dec_3);
CREATE INDEX idx_city_price ON rets_property ((LOWER(TRIM(L_City))), L_SystemPrice);
CREATE INDEX idx_city_price_beds ON rets_property ((LOWER(TRIM(L_City))), L_SystemPrice, L_Keyword2);
CREATE INDEX idx_zip_price_beds ON rets_property (L_Zip, L_SystemPrice, L_Keyword2);
CREATE INDEX idx_price_beds ON rets_property (L_SystemPrice, L_Keyword2);
CREATE INDEX idx_listed ON rets_property (ListingContractDate);

ANALYZE TABLE rets_property;