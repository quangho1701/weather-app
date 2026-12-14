CREATE SCHEMA IF NOT EXISTS weather;
CREATE TABLE IF NOT EXISTS weather.requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 input jsonb NOT NULL, name text NOT NULL, latitude double precision NOT NULL CHECK(latitude BETWEEN -90 AND 90),
 longitude double precision NOT NULL CHECK(longitude BETWEEN -180 AND 180), timezone text NOT NULL,
 start_date date NOT NULL, end_date date NOT NULL CHECK(end_date-start_date BETWEEN 0 AND 30),
 retrieved_at timestamptz NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS requests_newest ON weather.requests(created_at DESC,id DESC);
CREATE TABLE IF NOT EXISTS weather.daily (
 request_id uuid REFERENCES weather.requests(id) ON DELETE CASCADE,
 date date NOT NULL, minimum_c double precision NOT NULL, maximum_c double precision NOT NULL, mean_c double precision NOT NULL,
 source text NOT NULL CHECK(source IN ('historical','recent-model','forecast')),
 PRIMARY KEY(request_id,date), CHECK(minimum_c<=mean_c AND mean_c<=maximum_c)
);
