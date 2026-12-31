-- Catch rows written by the previous backend after the column was added.
UPDATE "OneTimeEventSchedule"
SET "dates" = ARRAY(
  SELECT day::timestamp(3)
  FROM generate_series(
    date_trunc('day', "startDate"),
    date_trunc('day', "endDate"),
    interval '1 day'
  ) AS day
  ORDER BY day
)
WHERE cardinality("dates") = 0;
