-- =====================================================================
-- DartsWM2027 – Zeitsteuerung: alle 10 Minuten Ergebnisse abrufen
-- Erst ausführen, wenn in Vercel BZZOIRO_TOKEN, SUPABASE_SERVICE_ROLE_KEY
-- und CRON_SECRET hinterlegt sind und die App neu online ist.
--
-- WICHTIG: Unten HIER_DAS_CRON_SECRET durch denselben Wert ersetzen wie
-- CRON_SECRET in Vercel. Die geänderte Fassung NICHT auf GitHub speichern.
-- =====================================================================

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Falls schon vorhanden: alten Auftrag entfernen
select cron.unschedule('dartswm-results')
  where exists (select 1 from cron.job where jobname = 'dartswm-results');

-- Alle 10 Minuten. Die App fragt Bzzoiro nur ab, wenn gerade eine Session läuft.
select cron.schedule(
  'dartswm-results',
  '*/10 * * * *',
  $$
  select net.http_get(
    url := 'https://dartswm2027.vercel.app/api/sync-results',
    headers := jsonb_build_object('Authorization', 'Bearer HIER_DAS_CRON_SECRET'),
    timeout_milliseconds := 20000
  );
  $$
);

-- Kontrolle (optional): letzte Aufrufe und Antworten
-- select * from cron.job_run_details order by start_time desc limit 10;
-- select status_code, content from net._http_response order by created desc limit 10;

-- Abschalten (nach der WM):
-- select cron.unschedule('dartswm-results');
