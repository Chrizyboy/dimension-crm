-- Gebäudeart «Gemeinde» (1.1.2027): Die Website halora.ch schickt als Kundenart auch «gemeinde». Damit die Anfrage
-- im Lead einen Platz hat, bekommt die Auswahlliste den Wert. Gemeinden laufen nie als Grossprojekt (Entscheid 0082).
insert into public.auswahlwerte (liste, schluessel, text_de, text_fr, reihenfolge)
values ('gebaeudeart', 'gemeinde', 'Gemeinde, öffentliches Gebäude', 'Commune, bâtiment public', 50)
on conflict (liste, schluessel) do nothing;
