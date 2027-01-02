-- Prüfrunde 6: «heute» ist der Schweizer Tag, auch kurz nach Mitternacht.
begin;
select plan(4);

select is(current_setting('TimeZone'), 'Europe/Zurich', 'Die Datenbank rechnet in Schweizer Zeit');
select is(('2027-01-01 23:52:00+00'::timestamptz)::date, '2027-01-02'::date,
  '00:52 Uhr am 2. Januar (Winter) ist der 2. Januar, nicht mehr der 1.');
select is(('2027-07-01 22:30:00+00'::timestamptz)::date, '2027-07-02'::date,
  '00:30 Uhr am 2. Juli (Sommerzeit) ist der 2. Juli');
select is(current_date, (now() at time zone 'Europe/Zurich')::date, 'current_date ist der Tag in Zürich');

select * from finish();
rollback;
