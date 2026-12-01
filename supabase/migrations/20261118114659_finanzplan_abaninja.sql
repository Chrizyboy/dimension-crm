-- Finanzplan für AbaNinja (Chris 1.12.2026): «übernimm alles aus dem Finanzplan so, dass es für AbaNinja passt.»
-- Jede Fixkosten-Position bekommt das Konto aus dem Kontenplan von AbaNinja, damit Plan und Buchhaltung dieselbe
-- Sprache sprechen (Leasing 4692, Versicherung Fahrzeug 4694, Miete 6000 …). Der Kontenplan liegt als Daten in
-- einstellungen.finanzen.kontenplan (Aufwandkonten 4000–8999, Namen wie in AbaNinja), nicht im Code.
-- Die Zahlen selbst (Fixkosten, Fahrzeuge) kommen nicht in Git (Repository öffentlich, Löhne), sondern als Daten-SQL.

alter table public.fixkosten add column if not exists konto text;
comment on column public.fixkosten.konto is 'Konto im Kontenplan von AbaNinja (z. B. 4692 Leasing Fahrzeuge).';

do $$
declare
  v jsonb := coalesce((select wert from public.einstellungen where schluessel = 'finanzen'), '{}');
  v_plan jsonb := $j$[
    {"nr": "4000", "name": "Achats marchandises"},
    {"nr": "4010", "name": "Variation de stock"},
    {"nr": "4090", "name": "Escomptes obtenues TVA"},
    {"nr": "4400", "name": "Travaux de ferblanterie"},
    {"nr": "4610", "name": "Frais de chantier"},
    {"nr": "4660", "name": "Achats petits outillages"},
    {"nr": "4670", "name": "Location matériel, outillage"},
    {"nr": "4680", "name": "Frais leasing outillage"},
    {"nr": "4690", "name": "Frais véhicules d'exploitation"},
    {"nr": "4691", "name": "Frais véhicules carburant"},
    {"nr": "4692", "name": "Frais leasing véhicules"},
    {"nr": "4694", "name": "Taxes et ass. véhicules"},
    {"nr": "4695", "name": "Part privée véhicules"},
    {"nr": "4999", "name": "Prélèvement panneaux stock"},
    {"nr": "5000", "name": "Salaires brut personnel d'administration"},
    {"nr": "5001", "name": "Parts privées véhicules (soumis ch. sociales)"},
    {"nr": "5005", "name": "Prestations d'assurance administration"},
    {"nr": "5006", "name": "Indemnités RHT administration"},
    {"nr": "5070", "name": "AVS/AI/AC/APG administration"},
    {"nr": "5071", "name": "Allocations familiale administration"},
    {"nr": "5072", "name": "Prévoyance professionnelle administration"},
    {"nr": "5073", "name": "Assurance accident LAA administration"},
    {"nr": "5074", "name": "Indemnité perte de gains maladie administration"},
    {"nr": "5075", "name": "Cotisations CCT administration"},
    {"nr": "5079", "name": "Impôts à la source administration"},
    {"nr": "5200", "name": "Salaires brut personnel d'exploitation"},
    {"nr": "5205", "name": "Prestations d'assurance exploitation"},
    {"nr": "5206", "name": "Indemnités RHT exploitation"},
    {"nr": "5270", "name": "AVS/AI/AC/APG exploitation"},
    {"nr": "5271", "name": "Allocations familiale exploitation"},
    {"nr": "5272", "name": "Prévoyance professionnelle LPP exploitation"},
    {"nr": "5273", "name": "Assurance accident LAA exploitation"},
    {"nr": "5274", "name": "Indemnité perte de gains maladie exploitation"},
    {"nr": "5275", "name": "Cotisations CCT exploitation"},
    {"nr": "5279", "name": "Impôts à la source exploitation"},
    {"nr": "5605", "name": "Prestations administratives"},
    {"nr": "5800", "name": "Autres charges de personnel exploitation"},
    {"nr": "5801", "name": "Autres charges de personnel administration"},
    {"nr": "5820", "name": "Frais déplacements et repas exploitation"},
    {"nr": "5821", "name": "Frais déplacements et repas administration"},
    {"nr": "5910", "name": "Location de personnel administratif"},
    {"nr": "5990", "name": "Location de personnel"},
    {"nr": "5998", "name": "Imputation frais de déplacements par chantier"},
    {"nr": "5999", "name": "Imputation heures par chantier"},
    {"nr": "6000", "name": "Location"},
    {"nr": "6040", "name": "Frais de nettoyage"},
    {"nr": "6300", "name": "Assurances et taxes diverses"},
    {"nr": "6400", "name": "Eclairage, chauffage"},
    {"nr": "6500", "name": "Frais de bureau"},
    {"nr": "6510", "name": "Frais de téléphone"},
    {"nr": "6515", "name": "Frais de ports"},
    {"nr": "6520", "name": "Dons, abonnements, cotisations"},
    {"nr": "6530", "name": "Honoraires divers"},
    {"nr": "6535", "name": "Honoraires et frais ISO"},
    {"nr": "6570", "name": "Frais informatique et internet"},
    {"nr": "6600", "name": "Frais publicités/décoration"},
    {"nr": "6620", "name": "Frais d'exposition"},
    {"nr": "6621", "name": "Frais manifestation / évènement interne"},
    {"nr": "6640", "name": "Frais voyages/clientèle"},
    {"nr": "6740", "name": "Frais divers"},
    {"nr": "6800", "name": "Intérêts et frais bancaires"},
    {"nr": "6803", "name": "Charges intérêts moratoires"},
    {"nr": "6850", "name": "Intérêts actifs"},
    {"nr": "6924", "name": "Amortissement 30% s/machines"},
    {"nr": "6930", "name": "Amortissement véhicules 40%"},
    {"nr": "6931", "name": "Amortissement locaux commerciaux et dépôts"},
    {"nr": "6999", "name": "Imputation ACE par chantier"},
    {"nr": "8000", "name": "Produits exceptionnels"},
    {"nr": "8010", "name": "Charges exceptionnelles"},
    {"nr": "8900", "name": "Impôts"},
    {"nr": "8901", "name": "Impôts périodes précédentes"}
  ]$j$;
  -- Spesen-Konten aus dem KMU-Kontenplan, die es in AbaNinja nicht gibt, auf das passende Konto dort.
  v_ersatz jsonb := '{"6210": "4691", "6200": "5820", "6500": "6740"}';
begin
  if not (v ? 'kontenplan') then
    v := v || jsonb_build_object('kontenplan', v_plan);
  end if;
  v := jsonb_set(v, '{spesen_kategorien}', coalesce((
    select jsonb_agg(case when v_ersatz ? (k ->> 'konto') then k || jsonb_build_object('konto', v_ersatz ->> (k ->> 'konto'))
                          else k end order by o)
      from jsonb_array_elements(coalesce(v -> 'spesen_kategorien', '[]')) with ordinality as a(k, o)), '[]'));
  insert into public.einstellungen (schluessel, wert) values ('finanzen', v)
  on conflict (schluessel) do update set wert = excluded.wert;
end
$$;
