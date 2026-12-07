-- =====================================================================
-- DartsWM2027 – Startzeiten 1. Runde (Session-Start, GMT/UTC) + PDC-Spielnummer
-- Erzeugt von draw/parse_schedule.py aus dem Wikipedia-Spielplan.
-- Einmalig im Supabase "SQL Editor" ausführen. Tippschluss je Spiel = 30 min vor Sessionbeginn.
-- =====================================================================

alter table public.matches add column if not exists match_no int;

begin;
update public.matches set scheduled_at = '2026-12-11T19:00:00Z', match_no = 1 where round_id = 'r1' and bracket_pos = 3;  -- Joe Cullen – Tommy Morris
update public.matches set scheduled_at = '2026-12-11T19:00:00Z', match_no = 2 where round_id = 'r1' and bracket_pos = 62;  -- Max Hopp – Greg Ritchie
update public.matches set scheduled_at = '2026-12-11T19:00:00Z', match_no = 3 where round_id = 'r1' and bracket_pos = 1;  -- Luke Littler – Christian Kist
update public.matches set scheduled_at = '2026-12-11T19:00:00Z', match_no = 4 where round_id = 'r1' and bracket_pos = 12;  -- Jeffrey de Graaf – David Fidler
update public.matches set scheduled_at = '2026-12-12T12:30:00Z', match_no = 5 where round_id = 'r1' and bracket_pos = 4;  -- Scott Williams – Jeffrey de Zwaan
update public.matches set scheduled_at = '2026-12-12T12:30:00Z', match_no = 6 where round_id = 'r1' and bracket_pos = 11;  -- Cameron Menzies – Jack Drayton
update public.matches set scheduled_at = '2026-12-12T12:30:00Z', match_no = 7 where round_id = 'r1' and bracket_pos = 14;  -- Callan Rydz – Kaya Baysal
update public.matches set scheduled_at = '2026-12-12T12:30:00Z', match_no = 8 where round_id = 'r1' and bracket_pos = 61;  -- Wessel Nijman – Jamai van den Herik
update public.matches set scheduled_at = '2026-12-12T19:00:00Z', match_no = 9 where round_id = 'r1' and bracket_pos = 2;  -- Maik Kuivenhoven – Adam Sevada
update public.matches set scheduled_at = '2026-12-12T19:00:00Z', match_no = 10 where round_id = 'r1' and bracket_pos = 43;  -- Niels Zonneveld – Gary Mawson
update public.matches set scheduled_at = '2026-12-12T19:00:00Z', match_no = 11 where round_id = 'r1' and bracket_pos = 9;  -- James Wade – Beau Greaves
update public.matches set scheduled_at = '2026-12-12T19:00:00Z', match_no = 12 where round_id = 'r1' and bracket_pos = 10;  -- Gabriel Clemens – Mal Cuming
update public.matches set scheduled_at = '2026-12-13T12:30:00Z', match_no = 13 where round_id = 'r1' and bracket_pos = 6;  -- Ian White – Kam Weng Cheng
update public.matches set scheduled_at = '2026-12-13T12:30:00Z', match_no = 14 where round_id = 'r1' and bracket_pos = 8;  -- Connor Scutt – Carl Wilson
update public.matches set scheduled_at = '2026-12-13T12:30:00Z', match_no = 15 where round_id = 'r1' and bracket_pos = 27;  -- Andrew Gilding – Lok Yin Lee
update public.matches set scheduled_at = '2026-12-13T12:30:00Z', match_no = 16 where round_id = 'r1' and bracket_pos = 5;  -- Chris Dobey – Cor Dekker
update public.matches set scheduled_at = '2026-12-13T19:00:00Z', match_no = 17 where round_id = 'r1' and bracket_pos = 44;  -- Madars Razma – Paolo Nebrida
update public.matches set scheduled_at = '2026-12-13T19:00:00Z', match_no = 18 where round_id = 'r1' and bracket_pos = 46;  -- Lukas Wenig – Vicky Pruim
update public.matches set scheduled_at = '2026-12-13T19:00:00Z', match_no = 19 where round_id = 'r1' and bracket_pos = 33;  -- Gian van Veen – Fred Krueger
update public.matches set scheduled_at = '2026-12-13T19:00:00Z', match_no = 20 where round_id = 'r1' and bracket_pos = 39;  -- Gary Anderson – Jurjen van der Velde
update public.matches set scheduled_at = '2026-12-14T19:00:00Z', match_no = 21 where round_id = 'r1' and bracket_pos = 28;  -- Kim Huybrechts – Haruki Muramatsu
update public.matches set scheduled_at = '2026-12-14T19:00:00Z', match_no = 22 where round_id = 'r1' and bracket_pos = 15;  -- Rob Cross – Derek Coulson
update public.matches set scheduled_at = '2026-12-14T19:00:00Z', match_no = 23 where round_id = 'r1' and bracket_pos = 41;  -- Ross Smith – Rusty-Jake Rodriguez
update public.matches set scheduled_at = '2026-12-14T19:00:00Z', match_no = 24 where round_id = 'r1' and bracket_pos = 40;  -- Michael Smith – Brody Klinge
update public.matches set scheduled_at = '2026-12-15T12:30:00Z', match_no = 25 where round_id = 'r1' and bracket_pos = 38;  -- Justin Hood – Daniel Larsson
update public.matches set scheduled_at = '2026-12-15T12:30:00Z', match_no = 26 where round_id = 'r1' and bracket_pos = 35;  -- Daryl Gurney – András Borbély
update public.matches set scheduled_at = '2026-12-15T12:30:00Z', match_no = 27 where round_id = 'r1' and bracket_pos = 50;  -- Alan Soutar – Alexander Merkx
update public.matches set scheduled_at = '2026-12-15T12:30:00Z', match_no = 28 where round_id = 'r1' and bracket_pos = 53;  -- Ryan Searle – Tom Sykes
update public.matches set scheduled_at = '2026-12-15T19:00:00Z', match_no = 29 where round_id = 'r1' and bracket_pos = 26;  -- Cristo Reyes – Archie Self
update public.matches set scheduled_at = '2026-12-15T19:00:00Z', match_no = 30 where round_id = 'r1' and bracket_pos = 22;  -- James Hurrell – Charlie Manby
update public.matches set scheduled_at = '2026-12-15T19:00:00Z', match_no = 31 where round_id = 'r1' and bracket_pos = 25;  -- Jonny Clayton – Joe Hunt
update public.matches set scheduled_at = '2026-12-15T19:00:00Z', match_no = 32 where round_id = 'r1' and bracket_pos = 63;  -- Damon Heta – Anton Östlund
update public.matches set scheduled_at = '2026-12-16T12:30:00Z', match_no = 33 where round_id = 'r1' and bracket_pos = 32;  -- Sebastian Białecki – Christian Perez
update public.matches set scheduled_at = '2026-12-16T12:30:00Z', match_no = 34 where round_id = 'r1' and bracket_pos = 42;  -- Rob Owen – David Cameron
update public.matches set scheduled_at = '2026-12-16T12:30:00Z', match_no = 35 where round_id = 'r1' and bracket_pos = 7;  -- Kevin Doets – Dawid Herberg
update public.matches set scheduled_at = '2026-12-16T12:30:00Z', match_no = 36 where round_id = 'r1' and bracket_pos = 21;  -- Josh Rock – Adam Gawlas
update public.matches set scheduled_at = '2026-12-16T19:00:00Z', match_no = 37 where round_id = 'r1' and bracket_pos = 30;  -- Karel Sedláček – David Munyua
update public.matches set scheduled_at = '2026-12-16T19:00:00Z', match_no = 38 where round_id = 'r1' and bracket_pos = 48;  -- Raymond van Barneveld – Gemma Hayter
update public.matches set scheduled_at = '2026-12-16T19:00:00Z', match_no = 39 where round_id = 'r1' and bracket_pos = 17;  -- Luke Humphries – Owen Bates
update public.matches set scheduled_at = '2026-12-16T19:00:00Z', match_no = 40 where round_id = 'r1' and bracket_pos = 51;  -- Niko Springer – Tom Bissell
update public.matches set scheduled_at = '2026-12-17T12:30:00Z', match_no = 41 where round_id = 'r1' and bracket_pos = 36;  -- Mensur Suljović – Stef Kosters
update public.matches set scheduled_at = '2026-12-17T12:30:00Z', match_no = 42 where round_id = 'r1' and bracket_pos = 20;  -- Ritchie Edhouse – Darius Labanauskas
update public.matches set scheduled_at = '2026-12-17T12:30:00Z', match_no = 43 where round_id = 'r1' and bracket_pos = 47;  -- Dirk van Duijvenbode – Rudie van Staden
update public.matches set scheduled_at = '2026-12-17T12:30:00Z', match_no = 44 where round_id = 'r1' and bracket_pos = 45;  -- Stephen Bunting – Motomu Sakai
update public.matches set scheduled_at = '2026-12-17T19:00:00Z', match_no = 45 where round_id = 'r1' and bracket_pos = 18;  -- Bradley Brooks – Paul Krohne
update public.matches set scheduled_at = '2026-12-17T19:00:00Z', match_no = 46 where round_id = 'r1' and bracket_pos = 23;  -- Jermaine Wattimena – Jesús Salate
update public.matches set scheduled_at = '2026-12-17T19:00:00Z', match_no = 47 where round_id = 'r1' and bracket_pos = 49;  -- Gerwyn Price – Raymond Smith
update public.matches set scheduled_at = '2026-12-17T19:00:00Z', match_no = 48 where round_id = 'r1' and bracket_pos = 24;  -- Ricky Evans – Darryl Pilgrim
update public.matches set scheduled_at = '2026-12-18T12:30:00Z', match_no = 49 where round_id = 'r1' and bracket_pos = 52;  -- Brendan Dolan – Ryuta Arihara
update public.matches set scheduled_at = '2026-12-18T12:30:00Z', match_no = 50 where round_id = 'r1' and bracket_pos = 59;  -- Ryan Joyce – Leon Weber
update public.matches set scheduled_at = '2026-12-18T12:30:00Z', match_no = 51 where round_id = 'r1' and bracket_pos = 34;  -- Peter Wright – Henry Coates
update public.matches set scheduled_at = '2026-12-18T12:30:00Z', match_no = 52 where round_id = 'r1' and bracket_pos = 29;  -- Martin Schindler – Mario Vandenbogaerde
update public.matches set scheduled_at = '2026-12-18T19:00:00Z', match_no = 53 where round_id = 'r1' and bracket_pos = 54;  -- Mickey Mansell – Cam Crabtree
update public.matches set scheduled_at = '2026-12-18T19:00:00Z', match_no = 54 where round_id = 'r1' and bracket_pos = 58;  -- Keane Barry – Fallon Sherrock
update public.matches set scheduled_at = '2026-12-18T19:00:00Z', match_no = 55 where round_id = 'r1' and bracket_pos = 57;  -- Michael van Gerwen – José Marques
update public.matches set scheduled_at = '2026-12-18T19:00:00Z', match_no = 56 where round_id = 'r1' and bracket_pos = 19;  -- William O'Connor – Lihao Wen
update public.matches set scheduled_at = '2026-12-19T12:30:00Z', match_no = 57 where round_id = 'r1' and bracket_pos = 56;  -- Richard Veenstra – Man Lok Leung
update public.matches set scheduled_at = '2026-12-19T12:30:00Z', match_no = 58 where round_id = 'r1' and bracket_pos = 64;  -- Dave Chisnall – Lisa Ashton
update public.matches set scheduled_at = '2026-12-19T12:30:00Z', match_no = 59 where round_id = 'r1' and bracket_pos = 31;  -- Krzysztof Ratajski – Jim Long
update public.matches set scheduled_at = '2026-12-19T12:30:00Z', match_no = 60 where round_id = 'r1' and bracket_pos = 37;  -- Danny Noppert – Brayden Hall
update public.matches set scheduled_at = '2026-12-19T19:00:00Z', match_no = 61 where round_id = 'r1' and bracket_pos = 60;  -- Mike De Decker – Nitin Kumar
update public.matches set scheduled_at = '2026-12-19T19:00:00Z', match_no = 62 where round_id = 'r1' and bracket_pos = 16;  -- Ricardo Pietreczko – Daniel Klose
update public.matches set scheduled_at = '2026-12-19T19:00:00Z', match_no = 63 where round_id = 'r1' and bracket_pos = 13;  -- Nathan Aspinall – Jimmy van Schie
update public.matches set scheduled_at = '2026-12-19T19:00:00Z', match_no = 64 where round_id = 'r1' and bracket_pos = 55;  -- Luke Woodhouse – Ben Robb
commit;

-- Kontrolle: sollte 64 Spiele mit Termin zeigen, erstes am 11.12. um 19:00 UTC (20:00 bei uns)
select count(*) as mit_termin, min(scheduled_at) as erstes_spiel from public.matches where round_id = 'r1' and scheduled_at is not null;
