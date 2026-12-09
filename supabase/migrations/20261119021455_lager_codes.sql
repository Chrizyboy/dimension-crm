-- Lager am Handy (Chris 08.12.2026: «mit dem Handy scannen und sehen, wo was ist»): Codes, die ein Artikel neben
-- seiner Artikelnummer trägt (EAN/Strichcode der Packung). Beim Scannen eines unbekannten Codes wählt man einmal den
-- Artikel, danach findet der Scan ihn direkt.

alter table public.artikel add column if not exists lager_codes text[] not null default '{}';

/**
 * Gescannten Code an einen Artikel hängen. Vereinheitlicht wie die App (Vorsilbe EAN/GTIN weg, nur Buchstaben und Ziffern, gross); ein Code gehört
 * höchstens einem Artikel. Darf jede angemeldete Person, die das Lager sieht (wie lager_buchen).
 */
create or replace function public.artikel_code_merken(p_artikel uuid, p_code text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  c text := upper(regexp_replace(regexp_replace(coalesce(p_code, ''), '^\s*(EAN|GTIN)\s*[:#]?\s*', '', 'i'),
                                  '[^0-9A-Za-z]', '', 'g'));
begin
  if auth.uid() is null then raise exception 'nicht_angemeldet'; end if;
  if length(c) < 4 or length(c) > 64 then raise exception 'lager.code_ungueltig'; end if;
  if exists (select 1 from public.artikel a
              where a.id <> p_artikel and a.geloescht_am is null and c = any (a.lager_codes)) then
    raise exception 'lager.code_vergeben';
  end if;
  update public.artikel
     set lager_codes = case when c = any (lager_codes) then lager_codes else lager_codes || c end
   where id = p_artikel and geloescht_am is null;
  if not found then raise exception 'lager.artikel_fehlt'; end if;
end
$$;

revoke execute on function public.artikel_code_merken(uuid, text) from public, anon;
grant execute on function public.artikel_code_merken(uuid, text) to authenticated;
