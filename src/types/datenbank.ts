// Automatisch erzeugt aus der lokalen Datenbank mit «npm run db:typen». Nie von Hand ändern.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      ablage_ordner: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          fehler: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          item_id: string | null;
          offerte_id: string | null;
          pfad: string | null;
          projekt_id: string | null;
          soll: string;
          stand: string | null;
          url: string | null;
          versucht_am: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fehler?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          item_id?: string | null;
          offerte_id?: string | null;
          pfad?: string | null;
          projekt_id?: string | null;
          soll?: string;
          stand?: string | null;
          url?: string | null;
          versucht_am?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fehler?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          item_id?: string | null;
          offerte_id?: string | null;
          pfad?: string | null;
          projekt_id?: string | null;
          soll?: string;
          stand?: string | null;
          url?: string | null;
          versucht_am?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "ablage_ordner_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: true;
            referencedRelation: "offerten";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ablage_ordner_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: true;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["offerte_id"];
          },
          {
            foreignKeyName: "ablage_ordner_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: true;
            referencedRelation: "offerten_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ablage_ordner_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: true;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ablage_ordner_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: true;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ablage_ordner_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: true;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ablage_ordner_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: true;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ablage_ordner_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: true;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ablage_ordner_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: true;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ablage_ordner_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: true;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ablage_ordner_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: true;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
        ];
      };
      ablauf_schritte: {
        Row: {
          ablauf_vorlage_id: string;
          alt_daten: Json | null;
          alt_id: string | null;
          auto: string | null;
          bewilligung: boolean;
          elektriker: boolean;
          erstellt_am: string;
          erstellt_von: string | null;
          frist_nach: string | null;
          frist_tage: number | null;
          geaendert_am: string;
          geloescht_am: string | null;
          hinweis_de: string | null;
          hinweis_fr: string | null;
          id: string;
          name_de: string;
          name_fr: string;
          pflicht: boolean;
          phase: string;
          reihenfolge: number;
          schluessel: string;
        };
        ComputedFields: never;
        Insert: {
          ablauf_vorlage_id: string;
          alt_daten?: Json | null;
          alt_id?: string | null;
          auto?: string | null;
          bewilligung?: boolean;
          elektriker?: boolean;
          erstellt_am?: string;
          erstellt_von?: string | null;
          frist_nach?: string | null;
          frist_tage?: number | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          hinweis_de?: string | null;
          hinweis_fr?: string | null;
          id?: string;
          name_de: string;
          name_fr: string;
          pflicht?: boolean;
          phase: string;
          reihenfolge: number;
          schluessel: string;
        };
        Update: {
          ablauf_vorlage_id?: string;
          alt_daten?: Json | null;
          alt_id?: string | null;
          auto?: string | null;
          bewilligung?: boolean;
          elektriker?: boolean;
          erstellt_am?: string;
          erstellt_von?: string | null;
          frist_nach?: string | null;
          frist_tage?: number | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          hinweis_de?: string | null;
          hinweis_fr?: string | null;
          id?: string;
          name_de?: string;
          name_fr?: string;
          pflicht?: boolean;
          phase?: string;
          reihenfolge?: number;
          schluessel?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ablauf_schritte_ablauf_vorlage_id_fkey";
            columns: ["ablauf_vorlage_id"];
            isOneToOne: false;
            referencedRelation: "ablauf_vorlagen";
            referencedColumns: ["id"];
          },
        ];
      };
      ablauf_vorlagen: {
        Row: {
          aktiv: boolean;
          alt_daten: Json | null;
          alt_id: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          name_de: string;
          name_fr: string;
          schluessel: string;
        };
        ComputedFields: never;
        Insert: {
          aktiv?: boolean;
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          name_de: string;
          name_fr: string;
          schluessel: string;
        };
        Update: {
          aktiv?: boolean;
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          name_de?: string;
          name_fr?: string;
          schluessel?: string;
        };
        Relationships: [];
      };
      abwesenheiten: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          art: string;
          bemerkung: string | null;
          bis: string;
          entscheid_am: string | null;
          entscheid_grund: string | null;
          entscheid_von: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          halbtag: boolean;
          id: string;
          kurs_id: string | null;
          outlook_id: string | null;
          person_id: string;
          quelle: string;
          status: string;
          von: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art: string;
          bemerkung?: string | null;
          bis: string;
          entscheid_am?: string | null;
          entscheid_grund?: string | null;
          entscheid_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          halbtag?: boolean;
          id?: string;
          kurs_id?: string | null;
          outlook_id?: string | null;
          person_id: string;
          quelle?: string;
          status?: string;
          von: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          bemerkung?: string | null;
          bis?: string;
          entscheid_am?: string | null;
          entscheid_grund?: string | null;
          entscheid_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          halbtag?: boolean;
          id?: string;
          kurs_id?: string | null;
          outlook_id?: string | null;
          person_id?: string;
          quelle?: string;
          status?: string;
          von?: string;
        };
        Relationships: [
          {
            foreignKeyName: "abwesenheiten_entscheid_von_fkey";
            columns: ["entscheid_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "abwesenheiten_entscheid_von_fkey";
            columns: ["entscheid_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "abwesenheiten_kurs_id_fkey";
            columns: ["kurs_id"];
            isOneToOne: false;
            referencedRelation: "kurse";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "abwesenheiten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "abwesenheiten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      aenderungsprotokoll: {
        Row: {
          aktion: string;
          benutzer: string | null;
          datensatz: string | null;
          id: number;
          nachher: Json | null;
          tabelle: string;
          vorher: Json | null;
          zeitpunkt: string;
        };
        ComputedFields: never;
        Insert: {
          aktion: string;
          benutzer?: string | null;
          datensatz?: string | null;
          id?: never;
          nachher?: Json | null;
          tabelle: string;
          vorher?: Json | null;
          zeitpunkt?: string;
        };
        Update: {
          aktion?: string;
          benutzer?: string | null;
          datensatz?: string | null;
          id?: never;
          nachher?: Json | null;
          tabelle?: string;
          vorher?: Json | null;
          zeitpunkt?: string;
        };
        Relationships: [];
      };
      aktivitaeten: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          art: string;
          ausschreibung_id: string | null;
          details: NonNullable<Json>;
          ergebnis: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          grossprojekt_id: string | null;
          id: string;
          kontakt_id: string | null;
          mail_kennung: string | null;
          mandant: string;
          offerte_id: string | null;
          person_id: string | null;
          projekt_id: string | null;
          richtung: string | null;
          text: string | null;
          verkaufschance_id: string | null;
          zeitpunkt: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art: string;
          ausschreibung_id?: string | null;
          details?: NonNullable<Json>;
          ergebnis?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          grossprojekt_id?: string | null;
          id?: string;
          kontakt_id?: string | null;
          mail_kennung?: string | null;
          mandant?: string;
          offerte_id?: string | null;
          person_id?: string | null;
          projekt_id?: string | null;
          richtung?: string | null;
          text?: string | null;
          verkaufschance_id?: string | null;
          zeitpunkt?: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          ausschreibung_id?: string | null;
          details?: NonNullable<Json>;
          ergebnis?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          grossprojekt_id?: string | null;
          id?: string;
          kontakt_id?: string | null;
          mail_kennung?: string | null;
          mandant?: string;
          offerte_id?: string | null;
          person_id?: string | null;
          projekt_id?: string | null;
          richtung?: string | null;
          text?: string | null;
          verkaufschance_id?: string | null;
          zeitpunkt?: string;
        };
        Relationships: [
          {
            foreignKeyName: "aktivitaeten_ausschreibung_id_fkey";
            columns: ["ausschreibung_id"];
            isOneToOne: false;
            referencedRelation: "ausschreibungen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "aktivitaeten_grossprojekt_id_fkey";
            columns: ["grossprojekt_id"];
            isOneToOne: false;
            referencedRelation: "grossprojekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "aktivitaeten_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "aktivitaeten_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "aktivitaeten_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "aktivitaeten_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "aktivitaeten_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "aktivitaeten_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "aktivitaeten_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "aktivitaeten_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "aktivitaeten_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["offerte_id"];
          },
          {
            foreignKeyName: "aktivitaeten_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "aktivitaeten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "aktivitaeten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "aktivitaeten_projekt_fk";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "aktivitaeten_projekt_fk";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "aktivitaeten_projekt_fk";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "aktivitaeten_projekt_fk";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "aktivitaeten_projekt_fk";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "aktivitaeten_projekt_fk";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "aktivitaeten_projekt_fk";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "aktivitaeten_projekt_fk";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "aktivitaeten_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: false;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "aktivitaeten_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: false;
            referencedRelation: "verkaufschancen";
            referencedColumns: ["id"];
          },
        ];
      };
      altes_protokoll: {
        Row: {
          aenderungen: NonNullable<Json>;
          aktion: string | null;
          alt_daten: Json | null;
          alt_id: string | null;
          datensatz: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          person: string | null;
          sammlung: string | null;
          zeitpunkt: string;
        };
        ComputedFields: never;
        Insert: {
          aenderungen?: NonNullable<Json>;
          aktion?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          datensatz?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          person?: string | null;
          sammlung?: string | null;
          zeitpunkt: string;
        };
        Update: {
          aenderungen?: NonNullable<Json>;
          aktion?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          datensatz?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          person?: string | null;
          sammlung?: string | null;
          zeitpunkt?: string;
        };
        Relationships: [];
      };
      anfrage_stufen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          am: string;
          betrag_rappen: number | null;
          deckungsbeitrag_rappen: number | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          mandant: string;
          projekt_id: string | null;
          stufe: string;
          verkaufschance_id: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          am: string;
          betrag_rappen?: number | null;
          deckungsbeitrag_rappen?: number | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          projekt_id?: string | null;
          stufe: string;
          verkaufschance_id: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          am?: string;
          betrag_rappen?: number | null;
          deckungsbeitrag_rappen?: number | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          projekt_id?: string | null;
          stufe?: string;
          verkaufschance_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "anfrage_stufen_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "anfrage_stufen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "anfrage_stufen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "anfrage_stufen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "anfrage_stufen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "anfrage_stufen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "anfrage_stufen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "anfrage_stufen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "anfrage_stufen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "anfrage_stufen_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: false;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "anfrage_stufen_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: false;
            referencedRelation: "verkaufschancen";
            referencedColumns: ["id"];
          },
        ];
      };
      anlagen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          garantie_bis: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          ibn_am: string | null;
          id: string;
          komponenten: NonNullable<Json>;
          leistung_kwp: number | null;
          mandant: string;
          monitoring: Json | null;
          naechste_kontrolle: string | null;
          notiz: string | null;
          objekt_id: string;
          projekt_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          garantie_bis?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          ibn_am?: string | null;
          id?: string;
          komponenten?: NonNullable<Json>;
          leistung_kwp?: number | null;
          mandant?: string;
          monitoring?: Json | null;
          naechste_kontrolle?: string | null;
          notiz?: string | null;
          objekt_id: string;
          projekt_id?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          garantie_bis?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          ibn_am?: string | null;
          id?: string;
          komponenten?: NonNullable<Json>;
          leistung_kwp?: number | null;
          mandant?: string;
          monitoring?: Json | null;
          naechste_kontrolle?: string | null;
          notiz?: string | null;
          objekt_id?: string;
          projekt_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "anlagen_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "anlagen_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["objekt_id"];
          },
          {
            foreignKeyName: "anlagen_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "objekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "anlagen_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["objekt_id"];
          },
          {
            foreignKeyName: "anlagen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "anlagen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "anlagen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "anlagen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "anlagen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "anlagen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "anlagen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "anlagen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
        ];
      };
      anschreiben: {
        Row: {
          abgelehnt_grund: string | null;
          alt_daten: Json | null;
          alt_id: string | null;
          an: string | null;
          antwort_am: string | null;
          antwort_art: string | null;
          art: string;
          aufgabe_id: string | null;
          ausgang_id: string | null;
          ausschreibung_id: string;
          betreff: string;
          bewilligt_am: string | null;
          bewilligt_von: string | null;
          dossier_kontakt_id: string;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          kanal: string;
          mandant: string;
          sprache: string;
          status: string;
          text: string;
          verkaufschance_id: string | null;
          versendet_am: string | null;
          versendet_von: string | null;
        };
        ComputedFields: never;
        Insert: {
          abgelehnt_grund?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          an?: string | null;
          antwort_am?: string | null;
          antwort_art?: string | null;
          art?: string;
          aufgabe_id?: string | null;
          ausgang_id?: string | null;
          ausschreibung_id: string;
          betreff: string;
          bewilligt_am?: string | null;
          bewilligt_von?: string | null;
          dossier_kontakt_id: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kanal: string;
          mandant?: string;
          sprache?: string;
          status?: string;
          text: string;
          verkaufschance_id?: string | null;
          versendet_am?: string | null;
          versendet_von?: string | null;
        };
        Update: {
          abgelehnt_grund?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          an?: string | null;
          antwort_am?: string | null;
          antwort_art?: string | null;
          art?: string;
          aufgabe_id?: string | null;
          ausgang_id?: string | null;
          ausschreibung_id?: string;
          betreff?: string;
          bewilligt_am?: string | null;
          bewilligt_von?: string | null;
          dossier_kontakt_id?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kanal?: string;
          mandant?: string;
          sprache?: string;
          status?: string;
          text?: string;
          verkaufschance_id?: string | null;
          versendet_am?: string | null;
          versendet_von?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "anschreiben_aufgabe_id_fkey";
            columns: ["aufgabe_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "anschreiben_aufgabe_id_fkey";
            columns: ["aufgabe_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "anschreiben_ausgang_id_fkey";
            columns: ["ausgang_id"];
            isOneToOne: false;
            referencedRelation: "ausgang_ansicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "anschreiben_ausgang_id_fkey";
            columns: ["ausgang_id"];
            isOneToOne: false;
            referencedRelation: "ausgangskorb";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "anschreiben_ausschreibung_id_fkey";
            columns: ["ausschreibung_id"];
            isOneToOne: false;
            referencedRelation: "ausschreibungen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "anschreiben_bewilligt_von_fkey";
            columns: ["bewilligt_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "anschreiben_bewilligt_von_fkey";
            columns: ["bewilligt_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "anschreiben_dossier_kontakt_id_fkey";
            columns: ["dossier_kontakt_id"];
            isOneToOne: false;
            referencedRelation: "ausschreibung_kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "anschreiben_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "anschreiben_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: false;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "anschreiben_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: false;
            referencedRelation: "verkaufschancen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "anschreiben_versendet_von_fkey";
            columns: ["versendet_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "anschreiben_versendet_von_fkey";
            columns: ["versendet_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      app_info: {
        Row: {
          geaendert_am: string;
          schluessel: string;
          wert: string;
        };
        ComputedFields: never;
        Insert: {
          geaendert_am?: string;
          schluessel: string;
          wert: string;
        };
        Update: {
          geaendert_am?: string;
          schluessel?: string;
          wert?: string;
        };
        Relationships: [];
      };
      arbeitsplan: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          notiz: string | null;
          person_id: string;
          posten: string;
          tag: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          notiz?: string | null;
          person_id: string;
          posten: string;
          tag: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          notiz?: string | null;
          person_id?: string;
          posten?: string;
          tag?: string;
        };
        Relationships: [
          {
            foreignKeyName: "arbeitsplan_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "arbeitsplan_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      artikel: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          archiv_grund: string | null;
          archiviert_am: string | null;
          archiviert_von: string | null;
          artikelnummer: string | null;
          bevorzugter_lieferant_id: string | null;
          datenblaetter: NonNullable<Json>;
          einheit: string;
          erstellt_am: string;
          erstellt_von: string | null;
          eturnity_namen: string[];
          garantie_jahre: number | null;
          geaendert_am: string;
          geloescht_am: string | null;
          gewicht_kg: number | null;
          hersteller_gruppe: string | null;
          id: string;
          kategorie: string;
          lager_codes: string[];
          lager_ekp_rappen: number | null;
          leistung_w: number | null;
          marge: number | null;
          masse: string | null;
          masse_art: string | null;
          masse_quelle: Json | null;
          nachfolger_id: string | null;
          name: string;
          quelle: string | null;
          rabatt: number | null;
          skonto: number | null;
          verkauf_rappen: number | null;
          zusammengefuehrt_in: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          archiv_grund?: string | null;
          archiviert_am?: string | null;
          archiviert_von?: string | null;
          artikelnummer?: string | null;
          bevorzugter_lieferant_id?: string | null;
          datenblaetter?: NonNullable<Json>;
          einheit?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          eturnity_namen?: string[];
          garantie_jahre?: number | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gewicht_kg?: number | null;
          hersteller_gruppe?: string | null;
          id?: string;
          kategorie: string;
          lager_codes?: string[];
          lager_ekp_rappen?: number | null;
          leistung_w?: number | null;
          marge?: number | null;
          masse?: string | null;
          masse_art?: string | null;
          masse_quelle?: Json | null;
          nachfolger_id?: string | null;
          name: string;
          quelle?: string | null;
          rabatt?: number | null;
          skonto?: number | null;
          verkauf_rappen?: number | null;
          zusammengefuehrt_in?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          archiv_grund?: string | null;
          archiviert_am?: string | null;
          archiviert_von?: string | null;
          artikelnummer?: string | null;
          bevorzugter_lieferant_id?: string | null;
          datenblaetter?: NonNullable<Json>;
          einheit?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          eturnity_namen?: string[];
          garantie_jahre?: number | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gewicht_kg?: number | null;
          hersteller_gruppe?: string | null;
          id?: string;
          kategorie?: string;
          lager_codes?: string[];
          lager_ekp_rappen?: number | null;
          leistung_w?: number | null;
          marge?: number | null;
          masse?: string | null;
          masse_art?: string | null;
          masse_quelle?: Json | null;
          nachfolger_id?: string | null;
          name?: string;
          quelle?: string | null;
          rabatt?: number | null;
          skonto?: number | null;
          verkauf_rappen?: number | null;
          zusammengefuehrt_in?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "artikel_bevorzugter_lieferant_id_fkey";
            columns: ["bevorzugter_lieferant_id"];
            isOneToOne: false;
            referencedRelation: "lieferanten";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "artikel_bevorzugter_lieferant_id_fkey";
            columns: ["bevorzugter_lieferant_id"];
            isOneToOne: false;
            referencedRelation: "lieferanten_kennzahlen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "artikel_nachfolger_id_fkey";
            columns: ["nachfolger_id"];
            isOneToOne: false;
            referencedRelation: "artikel";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "artikel_nachfolger_id_fkey";
            columns: ["nachfolger_id"];
            isOneToOne: false;
            referencedRelation: "artikel_stamm";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "artikel_nachfolger_id_fkey";
            columns: ["nachfolger_id"];
            isOneToOne: false;
            referencedRelation: "preisliste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "artikel_zusammengefuehrt_in_fkey";
            columns: ["zusammengefuehrt_in"];
            isOneToOne: false;
            referencedRelation: "artikel";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "artikel_zusammengefuehrt_in_fkey";
            columns: ["zusammengefuehrt_in"];
            isOneToOne: false;
            referencedRelation: "artikel_stamm";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "artikel_zusammengefuehrt_in_fkey";
            columns: ["zusammengefuehrt_in"];
            isOneToOne: false;
            referencedRelation: "preisliste";
            referencedColumns: ["id"];
          },
        ];
      };
      aufgaben: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          bezug_id: string | null;
          bezug_tabelle: string | null;
          erledigt_am: string | null;
          erledigt_notiz: string | null;
          erledigt_von: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          faellig_am: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          lauf_id: string | null;
          mandant: string;
          person_id: string | null;
          quelle: string | null;
          teilschritte: NonNullable<Json>;
          text: string | null;
          titel: string;
          vorgaenger_id: string | null;
          wichtig: boolean;
          wiederholung: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bezug_id?: string | null;
          bezug_tabelle?: string | null;
          erledigt_am?: string | null;
          erledigt_notiz?: string | null;
          erledigt_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          faellig_am?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          lauf_id?: string | null;
          mandant?: string;
          person_id?: string | null;
          quelle?: string | null;
          teilschritte?: NonNullable<Json>;
          text?: string | null;
          titel: string;
          vorgaenger_id?: string | null;
          wichtig?: boolean;
          wiederholung?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bezug_id?: string | null;
          bezug_tabelle?: string | null;
          erledigt_am?: string | null;
          erledigt_notiz?: string | null;
          erledigt_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          faellig_am?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          lauf_id?: string | null;
          mandant?: string;
          person_id?: string | null;
          quelle?: string | null;
          teilschritte?: NonNullable<Json>;
          text?: string | null;
          titel?: string;
          vorgaenger_id?: string | null;
          wichtig?: boolean;
          wiederholung?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "aufgaben_erledigt_von_fkey";
            columns: ["erledigt_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "aufgaben_erledigt_von_fkey";
            columns: ["erledigt_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "aufgaben_lauf_id_fkey";
            columns: ["lauf_id"];
            isOneToOne: false;
            referencedRelation: "automation_laeufe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "aufgaben_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "aufgaben_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "aufgaben_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "aufgaben_vorgaenger_id_fkey";
            columns: ["vorgaenger_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "aufgaben_vorgaenger_id_fkey";
            columns: ["vorgaenger_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["id"];
          },
        ];
      };
      aufgaben_kommentare: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          aufgabe_id: string;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          person_id: string | null;
          text: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          aufgabe_id: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          person_id?: string | null;
          text: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          aufgabe_id?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          person_id?: string | null;
          text?: string;
        };
        Relationships: [
          {
            foreignKeyName: "aufgaben_kommentare_aufgabe_id_fkey";
            columns: ["aufgabe_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "aufgaben_kommentare_aufgabe_id_fkey";
            columns: ["aufgabe_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "aufgaben_kommentare_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "aufgaben_kommentare_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      ausgangskorb: {
        Row: {
          absender_person_id: string | null;
          alt_daten: Json | null;
          alt_id: string | null;
          an: string;
          anhaenge: NonNullable<Json>;
          art: string;
          automatisch: boolean;
          betreff: string | null;
          bezug_id: string | null;
          bezug_tabelle: string | null;
          cc: string | null;
          erinnert_am: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          extern_id: string | null;
          fehler: string | null;
          freigegeben_am: string | null;
          freigegeben_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          gesendet_am: string | null;
          html: string | null;
          id: string;
          kanal: string;
          ki_auftrag: Json | null;
          ki_status: string | null;
          kontakt_id: string | null;
          mandant: string;
          offerte_id: string | null;
          projekt_id: string | null;
          rueckgaengig_bis: string | null;
          ruecklauf_am: string | null;
          schluessel: string | null;
          sende_ab: string | null;
          sprache: string;
          status: string;
          text: string | null;
          verkaufschance_id: string | null;
          versuche: number;
          verworfen_grund: string | null;
          verworfen_von: string | null;
          zurueck_am: string | null;
          zurueck_an: string | null;
          zurueck_notiz: string | null;
          zurueck_von: string | null;
        };
        ComputedFields: never;
        Insert: {
          absender_person_id?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          an: string;
          anhaenge?: NonNullable<Json>;
          art?: string;
          automatisch?: boolean;
          betreff?: string | null;
          bezug_id?: string | null;
          bezug_tabelle?: string | null;
          cc?: string | null;
          erinnert_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          extern_id?: string | null;
          fehler?: string | null;
          freigegeben_am?: string | null;
          freigegeben_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gesendet_am?: string | null;
          html?: string | null;
          id?: string;
          kanal?: string;
          ki_auftrag?: Json | null;
          ki_status?: string | null;
          kontakt_id?: string | null;
          mandant?: string;
          offerte_id?: string | null;
          projekt_id?: string | null;
          rueckgaengig_bis?: string | null;
          ruecklauf_am?: string | null;
          schluessel?: string | null;
          sende_ab?: string | null;
          sprache?: string;
          status?: string;
          text?: string | null;
          verkaufschance_id?: string | null;
          versuche?: number;
          verworfen_grund?: string | null;
          verworfen_von?: string | null;
          zurueck_am?: string | null;
          zurueck_an?: string | null;
          zurueck_notiz?: string | null;
          zurueck_von?: string | null;
        };
        Update: {
          absender_person_id?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          an?: string;
          anhaenge?: NonNullable<Json>;
          art?: string;
          automatisch?: boolean;
          betreff?: string | null;
          bezug_id?: string | null;
          bezug_tabelle?: string | null;
          cc?: string | null;
          erinnert_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          extern_id?: string | null;
          fehler?: string | null;
          freigegeben_am?: string | null;
          freigegeben_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gesendet_am?: string | null;
          html?: string | null;
          id?: string;
          kanal?: string;
          ki_auftrag?: Json | null;
          ki_status?: string | null;
          kontakt_id?: string | null;
          mandant?: string;
          offerte_id?: string | null;
          projekt_id?: string | null;
          rueckgaengig_bis?: string | null;
          ruecklauf_am?: string | null;
          schluessel?: string | null;
          sende_ab?: string | null;
          sprache?: string;
          status?: string;
          text?: string | null;
          verkaufschance_id?: string | null;
          versuche?: number;
          verworfen_grund?: string | null;
          verworfen_von?: string | null;
          zurueck_am?: string | null;
          zurueck_an?: string | null;
          zurueck_notiz?: string | null;
          zurueck_von?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "ausgangskorb_absender_person_id_fkey";
            columns: ["absender_person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "ausgangskorb_absender_person_id_fkey";
            columns: ["absender_person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausgangskorb_freigegeben_von_fkey";
            columns: ["freigegeben_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "ausgangskorb_freigegeben_von_fkey";
            columns: ["freigegeben_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausgangskorb_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausgangskorb_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausgangskorb_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausgangskorb_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausgangskorb_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "ausgangskorb_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "ausgangskorb_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "ausgangskorb_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausgangskorb_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["offerte_id"];
          },
          {
            foreignKeyName: "ausgangskorb_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausgangskorb_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ausgangskorb_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausgangskorb_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ausgangskorb_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ausgangskorb_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ausgangskorb_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ausgangskorb_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausgangskorb_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ausgangskorb_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: false;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausgangskorb_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: false;
            referencedRelation: "verkaufschancen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausgangskorb_verworfen_von_fkey";
            columns: ["verworfen_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "ausgangskorb_verworfen_von_fkey";
            columns: ["verworfen_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausgangskorb_zurueck_an_fkey";
            columns: ["zurueck_an"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "ausgangskorb_zurueck_an_fkey";
            columns: ["zurueck_an"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausgangskorb_zurueck_von_fkey";
            columns: ["zurueck_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "ausgangskorb_zurueck_von_fkey";
            columns: ["zurueck_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      ausschreibung_angebote: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          anbieter: string;
          ausschreibung_id: string;
          bemerkung: string | null;
          betrag_rappen: number;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          ort: string | null;
          rang: number | null;
          wir: boolean;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          anbieter: string;
          ausschreibung_id: string;
          bemerkung?: string | null;
          betrag_rappen: number;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          ort?: string | null;
          rang?: number | null;
          wir?: boolean;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          anbieter?: string;
          ausschreibung_id?: string;
          bemerkung?: string | null;
          betrag_rappen?: number;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          ort?: string | null;
          rang?: number | null;
          wir?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "ausschreibung_angebote_ausschreibung_id_fkey";
            columns: ["ausschreibung_id"];
            isOneToOne: false;
            referencedRelation: "ausschreibungen";
            referencedColumns: ["id"];
          },
        ];
      };
      ausschreibung_kontakte: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          art: string;
          ausschreibung_id: string;
          email: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          firma: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          kontakt_id: string | null;
          name: string;
          notiz: string | null;
          ort: string | null;
          plz: string | null;
          quelle_link: string;
          rolle: string;
          sprache: string;
          strasse: string | null;
          telefon: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art: string;
          ausschreibung_id: string;
          email?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          firma?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kontakt_id?: string | null;
          name: string;
          notiz?: string | null;
          ort?: string | null;
          plz?: string | null;
          quelle_link: string;
          rolle: string;
          sprache?: string;
          strasse?: string | null;
          telefon?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          ausschreibung_id?: string;
          email?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          firma?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kontakt_id?: string | null;
          name?: string;
          notiz?: string | null;
          ort?: string | null;
          plz?: string | null;
          quelle_link?: string;
          rolle?: string;
          sprache?: string;
          strasse?: string | null;
          telefon?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "ausschreibung_kontakte_ausschreibung_id_fkey";
            columns: ["ausschreibung_id"];
            isOneToOne: false;
            referencedRelation: "ausschreibungen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausschreibung_kontakte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausschreibung_kontakte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausschreibung_kontakte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausschreibung_kontakte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausschreibung_kontakte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "ausschreibung_kontakte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
        ];
      };
      ausschreibungen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          anbieter_anzahl: number | null;
          angebot_rappen: number | null;
          arge: boolean | null;
          art: string;
          auftragsart: string | null;
          ausfuehrung_bis: string | null;
          ausfuehrung_von: string | null;
          ausloeser: string | null;
          ausloeser_am: string | null;
          bauherr: string | null;
          bauherr_art: string | null;
          begruendung: string | null;
          beobachten_seit: string | null;
          beschreibung: string | null;
          beschwerde_bis: string | null;
          bindefrist_monate: number | null;
          checkliste: NonNullable<Json>;
          debriefing_am: string | null;
          eignung_ref_kwp: number | null;
          eingabe_adresse: string | null;
          eingereicht_am: string | null;
          eingereicht_form: string | null;
          entscheid_am: string | null;
          entscheid_datum: string | null;
          entscheid_von: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          fahrzeit_min: number | null;
          frist: string | null;
          frist_begehung: string | null;
          frist_eingabe: string | null;
          frist_fragen: string | null;
          frist_oeffnung: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          gemeinde: string | null;
          gewinner: string | null;
          gng_am: string | null;
          gng_entscheid: string | null;
          gng_grund: string | null;
          gng_von: string | null;
          gng_vorschlag: Json | null;
          grund: string | null;
          haupt_id: string | null;
          id: string;
          kanton: string | null;
          kontaktsperre_bis: string | null;
          korrigiert_am: string | null;
          kriterien: NonNullable<Json>;
          leistung_kwp: number | null;
          mandant: string;
          nummer: string | null;
          offerte_id: string | null;
          ohne_protokoll: string | null;
          parzelle: string | null;
          plz: string | null;
          prioritaet: string | null;
          projekt_id: string | null;
          pruefung_am: string | null;
          pruefung_von: string | null;
          publiziert_am: string | null;
          punkte: number;
          quell_id: string | null;
          quell_url: string | null;
          quelle: string;
          rang: number | null;
          rohdaten: Json | null;
          schaetzung_rappen: number | null;
          sprache: string;
          spur: string;
          standort_id: string | null;
          status: string;
          titel: string;
          varianten: boolean | null;
          verantwortlich_id: string | null;
          verfahren: string | null;
          vergabestelle: string | null;
          vergabestelle_kontakt_id: string | null;
          verkaufschance_id: string | null;
          wiedervorlage_am: string | null;
          zuschlag_erwartet: string | null;
          zuschlag_rappen: number | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          anbieter_anzahl?: number | null;
          angebot_rappen?: number | null;
          arge?: boolean | null;
          art: string;
          auftragsart?: string | null;
          ausfuehrung_bis?: string | null;
          ausfuehrung_von?: string | null;
          ausloeser?: string | null;
          ausloeser_am?: string | null;
          bauherr?: string | null;
          bauherr_art?: string | null;
          begruendung?: string | null;
          beobachten_seit?: string | null;
          beschreibung?: string | null;
          beschwerde_bis?: string | null;
          bindefrist_monate?: number | null;
          checkliste?: NonNullable<Json>;
          debriefing_am?: string | null;
          eignung_ref_kwp?: number | null;
          eingabe_adresse?: string | null;
          eingereicht_am?: string | null;
          eingereicht_form?: string | null;
          entscheid_am?: string | null;
          entscheid_datum?: string | null;
          entscheid_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fahrzeit_min?: number | null;
          frist?: string | null;
          frist_begehung?: string | null;
          frist_eingabe?: string | null;
          frist_fragen?: string | null;
          frist_oeffnung?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gemeinde?: string | null;
          gewinner?: string | null;
          gng_am?: string | null;
          gng_entscheid?: string | null;
          gng_grund?: string | null;
          gng_von?: string | null;
          gng_vorschlag?: Json | null;
          grund?: string | null;
          haupt_id?: string | null;
          id?: string;
          kanton?: string | null;
          kontaktsperre_bis?: string | null;
          korrigiert_am?: string | null;
          kriterien?: NonNullable<Json>;
          leistung_kwp?: number | null;
          mandant?: string;
          nummer?: string | null;
          offerte_id?: string | null;
          ohne_protokoll?: string | null;
          parzelle?: string | null;
          plz?: string | null;
          prioritaet?: string | null;
          projekt_id?: string | null;
          pruefung_am?: string | null;
          pruefung_von?: string | null;
          publiziert_am?: string | null;
          punkte?: number;
          quell_id?: string | null;
          quell_url?: string | null;
          quelle: string;
          rang?: number | null;
          rohdaten?: Json | null;
          schaetzung_rappen?: number | null;
          sprache?: string;
          spur: string;
          standort_id?: string | null;
          status?: string;
          titel: string;
          varianten?: boolean | null;
          verantwortlich_id?: string | null;
          verfahren?: string | null;
          vergabestelle?: string | null;
          vergabestelle_kontakt_id?: string | null;
          verkaufschance_id?: string | null;
          wiedervorlage_am?: string | null;
          zuschlag_erwartet?: string | null;
          zuschlag_rappen?: number | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          anbieter_anzahl?: number | null;
          angebot_rappen?: number | null;
          arge?: boolean | null;
          art?: string;
          auftragsart?: string | null;
          ausfuehrung_bis?: string | null;
          ausfuehrung_von?: string | null;
          ausloeser?: string | null;
          ausloeser_am?: string | null;
          bauherr?: string | null;
          bauherr_art?: string | null;
          begruendung?: string | null;
          beobachten_seit?: string | null;
          beschreibung?: string | null;
          beschwerde_bis?: string | null;
          bindefrist_monate?: number | null;
          checkliste?: NonNullable<Json>;
          debriefing_am?: string | null;
          eignung_ref_kwp?: number | null;
          eingabe_adresse?: string | null;
          eingereicht_am?: string | null;
          eingereicht_form?: string | null;
          entscheid_am?: string | null;
          entscheid_datum?: string | null;
          entscheid_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fahrzeit_min?: number | null;
          frist?: string | null;
          frist_begehung?: string | null;
          frist_eingabe?: string | null;
          frist_fragen?: string | null;
          frist_oeffnung?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gemeinde?: string | null;
          gewinner?: string | null;
          gng_am?: string | null;
          gng_entscheid?: string | null;
          gng_grund?: string | null;
          gng_von?: string | null;
          gng_vorschlag?: Json | null;
          grund?: string | null;
          haupt_id?: string | null;
          id?: string;
          kanton?: string | null;
          kontaktsperre_bis?: string | null;
          korrigiert_am?: string | null;
          kriterien?: NonNullable<Json>;
          leistung_kwp?: number | null;
          mandant?: string;
          nummer?: string | null;
          offerte_id?: string | null;
          ohne_protokoll?: string | null;
          parzelle?: string | null;
          plz?: string | null;
          prioritaet?: string | null;
          projekt_id?: string | null;
          pruefung_am?: string | null;
          pruefung_von?: string | null;
          publiziert_am?: string | null;
          punkte?: number;
          quell_id?: string | null;
          quell_url?: string | null;
          quelle?: string;
          rang?: number | null;
          rohdaten?: Json | null;
          schaetzung_rappen?: number | null;
          sprache?: string;
          spur?: string;
          standort_id?: string | null;
          status?: string;
          titel?: string;
          varianten?: boolean | null;
          verantwortlich_id?: string | null;
          verfahren?: string | null;
          vergabestelle?: string | null;
          vergabestelle_kontakt_id?: string | null;
          verkaufschance_id?: string | null;
          wiedervorlage_am?: string | null;
          zuschlag_erwartet?: string | null;
          zuschlag_rappen?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "ausschreibungen_entscheid_von_fkey";
            columns: ["entscheid_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "ausschreibungen_entscheid_von_fkey";
            columns: ["entscheid_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausschreibungen_gng_von_fkey";
            columns: ["gng_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "ausschreibungen_gng_von_fkey";
            columns: ["gng_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausschreibungen_haupt_id_fkey";
            columns: ["haupt_id"];
            isOneToOne: false;
            referencedRelation: "ausschreibungen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausschreibungen_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "ausschreibungen_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausschreibungen_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["offerte_id"];
          },
          {
            foreignKeyName: "ausschreibungen_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausschreibungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ausschreibungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausschreibungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ausschreibungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ausschreibungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ausschreibungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ausschreibungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausschreibungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ausschreibungen_pruefung_von_fkey";
            columns: ["pruefung_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "ausschreibungen_pruefung_von_fkey";
            columns: ["pruefung_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausschreibungen_standort_id_fkey";
            columns: ["standort_id"];
            isOneToOne: false;
            referencedRelation: "standorte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausschreibungen_verantwortlich_id_fkey";
            columns: ["verantwortlich_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "ausschreibungen_verantwortlich_id_fkey";
            columns: ["verantwortlich_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausschreibungen_vergabestelle_kontakt_id_fkey";
            columns: ["vergabestelle_kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausschreibungen_vergabestelle_kontakt_id_fkey";
            columns: ["vergabestelle_kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausschreibungen_vergabestelle_kontakt_id_fkey";
            columns: ["vergabestelle_kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausschreibungen_vergabestelle_kontakt_id_fkey";
            columns: ["vergabestelle_kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausschreibungen_vergabestelle_kontakt_id_fkey";
            columns: ["vergabestelle_kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "ausschreibungen_vergabestelle_kontakt_id_fkey";
            columns: ["vergabestelle_kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "ausschreibungen_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: false;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausschreibungen_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: false;
            referencedRelation: "verkaufschancen";
            referencedColumns: ["id"];
          },
        ];
      };
      auswahlwerte: {
        Row: {
          aktiv: boolean;
          alt_daten: Json | null;
          alt_id: string | null;
          eigenschaften: NonNullable<Json>;
          erstellt_am: string;
          erstellt_von: string | null;
          farbe: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          liste: string;
          reihenfolge: number;
          schluessel: string;
          text_de: string;
          text_fr: string;
        };
        ComputedFields: never;
        Insert: {
          aktiv?: boolean;
          alt_daten?: Json | null;
          alt_id?: string | null;
          eigenschaften?: NonNullable<Json>;
          erstellt_am?: string;
          erstellt_von?: string | null;
          farbe?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          liste: string;
          reihenfolge?: number;
          schluessel: string;
          text_de: string;
          text_fr: string;
        };
        Update: {
          aktiv?: boolean;
          alt_daten?: Json | null;
          alt_id?: string | null;
          eigenschaften?: NonNullable<Json>;
          erstellt_am?: string;
          erstellt_von?: string | null;
          farbe?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          liste?: string;
          reihenfolge?: number;
          schluessel?: string;
          text_de?: string;
          text_fr?: string;
        };
        Relationships: [];
      };
      automation_laeufe: {
        Row: {
          automation_id: string;
          beendet_am: string | null;
          bezug_id: string | null;
          ereignis: string;
          erstellt_am: string;
          fehler: number;
          geaendert_am: string;
          gestoppt_grund: string | null;
          gestoppt_von: string | null;
          id: string;
          kontakt_id: string | null;
          nur_schritt: number | null;
          protokoll: NonNullable<Json>;
          schritt: number;
          signal_id: number;
          stand: string;
          tabelle: string | null;
          titel: string | null;
          weiter_am: string;
        };
        ComputedFields: never;
        Insert: {
          automation_id: string;
          beendet_am?: string | null;
          bezug_id?: string | null;
          ereignis: string;
          erstellt_am?: string;
          fehler?: number;
          geaendert_am?: string;
          gestoppt_grund?: string | null;
          gestoppt_von?: string | null;
          id?: string;
          kontakt_id?: string | null;
          nur_schritt?: number | null;
          protokoll?: NonNullable<Json>;
          schritt?: number;
          signal_id: number;
          stand?: string;
          tabelle?: string | null;
          titel?: string | null;
          weiter_am?: string;
        };
        Update: {
          automation_id?: string;
          beendet_am?: string | null;
          bezug_id?: string | null;
          ereignis?: string;
          erstellt_am?: string;
          fehler?: number;
          geaendert_am?: string;
          gestoppt_grund?: string | null;
          gestoppt_von?: string | null;
          id?: string;
          kontakt_id?: string | null;
          nur_schritt?: number | null;
          protokoll?: NonNullable<Json>;
          schritt?: number;
          signal_id?: number;
          stand?: string;
          tabelle?: string | null;
          titel?: string | null;
          weiter_am?: string;
        };
        Relationships: [
          {
            foreignKeyName: "automation_laeufe_automation_id_fkey";
            columns: ["automation_id"];
            isOneToOne: false;
            referencedRelation: "automationen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "automation_laeufe_gestoppt_von_fkey";
            columns: ["gestoppt_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "automation_laeufe_gestoppt_von_fkey";
            columns: ["gestoppt_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "automation_laeufe_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "automation_laeufe_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "automation_laeufe_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "automation_laeufe_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "automation_laeufe_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "automation_laeufe_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
        ];
      };
      automationen: {
        Row: {
          aktionen: NonNullable<Json>;
          aktiv: boolean;
          aktiv_seit: string | null;
          alt_daten: Json | null;
          alt_id: string | null;
          ausfuehren_als: string | null;
          ausloeser: string;
          bedingungen: NonNullable<Json>;
          beschreibung_de: string | null;
          beschreibung_fr: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          kontakt_pause_tage: number | null;
          modus: string;
          name_de: string;
          name_fr: string;
          reihenfolge: number;
          versandfenster: Json | null;
          vorlage: string | null;
        };
        ComputedFields: never;
        Insert: {
          aktionen?: NonNullable<Json>;
          aktiv?: boolean;
          aktiv_seit?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          ausfuehren_als?: string | null;
          ausloeser: string;
          bedingungen?: NonNullable<Json>;
          beschreibung_de?: string | null;
          beschreibung_fr?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kontakt_pause_tage?: number | null;
          modus?: string;
          name_de: string;
          name_fr: string;
          reihenfolge?: number;
          versandfenster?: Json | null;
          vorlage?: string | null;
        };
        Update: {
          aktionen?: NonNullable<Json>;
          aktiv?: boolean;
          aktiv_seit?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          ausfuehren_als?: string | null;
          ausloeser?: string;
          bedingungen?: NonNullable<Json>;
          beschreibung_de?: string | null;
          beschreibung_fr?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kontakt_pause_tage?: number | null;
          modus?: string;
          name_de?: string;
          name_fr?: string;
          reihenfolge?: number;
          versandfenster?: Json | null;
          vorlage?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "automationen_ausfuehren_als_fkey";
            columns: ["ausfuehren_als"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "automationen_ausfuehren_als_fkey";
            columns: ["ausfuehren_als"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      baustellen_meldungen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          art: string;
          erledigt_am: string | null;
          erledigt_notiz: string | null;
          erledigt_von: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          mandant: string;
          nummer: string;
          person_id: string | null;
          projekt_id: string | null;
          rapport_id: string | null;
          service_fall_id: string | null;
          text: string;
          weiter: boolean;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art: string;
          erledigt_am?: string | null;
          erledigt_notiz?: string | null;
          erledigt_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          nummer?: string;
          person_id?: string | null;
          projekt_id?: string | null;
          rapport_id?: string | null;
          service_fall_id?: string | null;
          text: string;
          weiter?: boolean;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          erledigt_am?: string | null;
          erledigt_notiz?: string | null;
          erledigt_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          nummer?: string;
          person_id?: string | null;
          projekt_id?: string | null;
          rapport_id?: string | null;
          service_fall_id?: string | null;
          text?: string;
          weiter?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "baustellen_meldungen_erledigt_von_fkey";
            columns: ["erledigt_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_erledigt_von_fkey";
            columns: ["erledigt_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "baustellen_meldungen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_rapport_id_fkey";
            columns: ["rapport_id"];
            isOneToOne: false;
            referencedRelation: "offene_service_rapporte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_rapport_id_fkey";
            columns: ["rapport_id"];
            isOneToOne: false;
            referencedRelation: "rapporte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_rapport_id_fkey";
            columns: ["rapport_id"];
            isOneToOne: false;
            referencedRelation: "rapporte_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_service_fall_id_fkey";
            columns: ["service_fall_id"];
            isOneToOne: false;
            referencedRelation: "service_faelle";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_service_fall_id_fkey";
            columns: ["service_fall_id"];
            isOneToOne: false;
            referencedRelation: "service_termine";
            referencedColumns: ["id"];
          },
        ];
      };
      benachrichtigungen: {
        Row: {
          art: string;
          ausgeblendet_am: string | null;
          erstellt_am: string;
          gelesen_am: string | null;
          id: string;
          lauf_id: string | null;
          person_id: string;
          popup: boolean;
          text_de: string | null;
          text_fr: string | null;
          titel_de: string;
          titel_fr: string;
          ziel: string | null;
        };
        ComputedFields: never;
        Insert: {
          art?: string;
          ausgeblendet_am?: string | null;
          erstellt_am?: string;
          gelesen_am?: string | null;
          id?: string;
          lauf_id?: string | null;
          person_id: string;
          popup?: boolean;
          text_de?: string | null;
          text_fr?: string | null;
          titel_de: string;
          titel_fr: string;
          ziel?: string | null;
        };
        Update: {
          art?: string;
          ausgeblendet_am?: string | null;
          erstellt_am?: string;
          gelesen_am?: string | null;
          id?: string;
          lauf_id?: string | null;
          person_id?: string;
          popup?: boolean;
          text_de?: string | null;
          text_fr?: string | null;
          titel_de?: string;
          titel_fr?: string;
          ziel?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "benachrichtigungen_lauf_id_fkey";
            columns: ["lauf_id"];
            isOneToOne: false;
            referencedRelation: "automation_laeufe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "benachrichtigungen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "benachrichtigungen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      bestellpositionen: {
        Row: {
          ab_ek_rappen: number | null;
          ab_menge: number | null;
          alt_daten: Json | null;
          alt_id: string | null;
          artikel_id: string | null;
          artikelnummer: string | null;
          bestellung_id: string;
          bezeichnung: string;
          einheit: string;
          ek_rappen: number | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geliefert_menge: number;
          geloescht_am: string | null;
          id: string;
          menge: number;
          projekt_material_id: string | null;
          reihenfolge: number;
          seriennummern: string[];
        };
        ComputedFields: never;
        Insert: {
          ab_ek_rappen?: number | null;
          ab_menge?: number | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          artikel_id?: string | null;
          artikelnummer?: string | null;
          bestellung_id: string;
          bezeichnung: string;
          einheit?: string;
          ek_rappen?: number | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geliefert_menge?: number;
          geloescht_am?: string | null;
          id?: string;
          menge: number;
          projekt_material_id?: string | null;
          reihenfolge?: number;
          seriennummern?: string[];
        };
        Update: {
          ab_ek_rappen?: number | null;
          ab_menge?: number | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          artikel_id?: string | null;
          artikelnummer?: string | null;
          bestellung_id?: string;
          bezeichnung?: string;
          einheit?: string;
          ek_rappen?: number | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geliefert_menge?: number;
          geloescht_am?: string | null;
          id?: string;
          menge?: number;
          projekt_material_id?: string | null;
          reihenfolge?: number;
          seriennummern?: string[];
        };
        Relationships: [
          {
            foreignKeyName: "bestellpositionen_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "artikel";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bestellpositionen_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "artikel_stamm";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bestellpositionen_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "preisliste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bestellpositionen_bestellung_id_fkey";
            columns: ["bestellung_id"];
            isOneToOne: false;
            referencedRelation: "bestellungen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bestellpositionen_bestellung_id_fkey";
            columns: ["bestellung_id"];
            isOneToOne: false;
            referencedRelation: "bestellungen_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bestellpositionen_projekt_material_id_fkey";
            columns: ["projekt_material_id"];
            isOneToOne: false;
            referencedRelation: "projekt_material";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bestellpositionen_projekt_material_id_fkey";
            columns: ["projekt_material_id"];
            isOneToOne: false;
            referencedRelation: "projekt_material_stand";
            referencedColumns: ["id"];
          },
        ];
      };
      bestellungen: {
        Row: {
          ab_am: string | null;
          ab_nummer: string | null;
          ab_termin: string | null;
          ab_total_rappen: number | null;
          alt_daten: Json | null;
          alt_id: string | null;
          bestaetigt_am: string | null;
          bestellt_am: string | null;
          bestellt_von: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          freigegeben_am: string | null;
          freigegeben_von: string | null;
          geaendert_am: string;
          geliefert_am: string | null;
          geloescht_am: string | null;
          id: string;
          kontakt_vor_ort: string | null;
          lagerort_id: string | null;
          lieferant_id: string;
          lieferhinweis: string | null;
          lieferscheine: string[];
          liefertermin: string | null;
          mandant: string;
          nachgefragt_am: string | null;
          notiz: string | null;
          nummer: string;
          projekt_id: string | null;
          rechnung_geprueft_am: string | null;
          rechnung_geprueft_von: string | null;
          rechnung_kreditor_id: string | null;
          rechnung_notiz: string | null;
          rechnung_nummer: string | null;
          rechnung_rappen: number | null;
          status: string;
          storniert_grund: string | null;
          total_rappen: number | null;
          tracking: string | null;
          vorgelegt_am: string | null;
        };
        ComputedFields: never;
        Insert: {
          ab_am?: string | null;
          ab_nummer?: string | null;
          ab_termin?: string | null;
          ab_total_rappen?: number | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          bestaetigt_am?: string | null;
          bestellt_am?: string | null;
          bestellt_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          freigegeben_am?: string | null;
          freigegeben_von?: string | null;
          geaendert_am?: string;
          geliefert_am?: string | null;
          geloescht_am?: string | null;
          id?: string;
          kontakt_vor_ort?: string | null;
          lagerort_id?: string | null;
          lieferant_id: string;
          lieferhinweis?: string | null;
          lieferscheine?: string[];
          liefertermin?: string | null;
          mandant?: string;
          nachgefragt_am?: string | null;
          notiz?: string | null;
          nummer?: string;
          projekt_id?: string | null;
          rechnung_geprueft_am?: string | null;
          rechnung_geprueft_von?: string | null;
          rechnung_kreditor_id?: string | null;
          rechnung_notiz?: string | null;
          rechnung_nummer?: string | null;
          rechnung_rappen?: number | null;
          status?: string;
          storniert_grund?: string | null;
          total_rappen?: number | null;
          tracking?: string | null;
          vorgelegt_am?: string | null;
        };
        Update: {
          ab_am?: string | null;
          ab_nummer?: string | null;
          ab_termin?: string | null;
          ab_total_rappen?: number | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          bestaetigt_am?: string | null;
          bestellt_am?: string | null;
          bestellt_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          freigegeben_am?: string | null;
          freigegeben_von?: string | null;
          geaendert_am?: string;
          geliefert_am?: string | null;
          geloescht_am?: string | null;
          id?: string;
          kontakt_vor_ort?: string | null;
          lagerort_id?: string | null;
          lieferant_id?: string;
          lieferhinweis?: string | null;
          lieferscheine?: string[];
          liefertermin?: string | null;
          mandant?: string;
          nachgefragt_am?: string | null;
          notiz?: string | null;
          nummer?: string;
          projekt_id?: string | null;
          rechnung_geprueft_am?: string | null;
          rechnung_geprueft_von?: string | null;
          rechnung_kreditor_id?: string | null;
          rechnung_notiz?: string | null;
          rechnung_nummer?: string | null;
          rechnung_rappen?: number | null;
          status?: string;
          storniert_grund?: string | null;
          total_rappen?: number | null;
          tracking?: string | null;
          vorgelegt_am?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "bestellungen_bestellt_von_fkey";
            columns: ["bestellt_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "bestellungen_bestellt_von_fkey";
            columns: ["bestellt_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bestellungen_freigegeben_von_fkey";
            columns: ["freigegeben_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "bestellungen_freigegeben_von_fkey";
            columns: ["freigegeben_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bestellungen_lagerort_id_fkey";
            columns: ["lagerort_id"];
            isOneToOne: false;
            referencedRelation: "lagerorte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bestellungen_lieferant_id_fkey";
            columns: ["lieferant_id"];
            isOneToOne: false;
            referencedRelation: "lieferanten";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bestellungen_lieferant_id_fkey";
            columns: ["lieferant_id"];
            isOneToOne: false;
            referencedRelation: "lieferanten_kennzahlen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bestellungen_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "bestellungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "bestellungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bestellungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "bestellungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "bestellungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "bestellungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "bestellungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bestellungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "bestellungen_rechnung_geprueft_von_fkey";
            columns: ["rechnung_geprueft_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "bestellungen_rechnung_geprueft_von_fkey";
            columns: ["rechnung_geprueft_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bestellungen_rechnung_kreditor_id_fkey";
            columns: ["rechnung_kreditor_id"];
            isOneToOne: false;
            referencedRelation: "kreditor_zahlungen";
            referencedColumns: ["id"];
          },
        ];
      };
      bewertungsanfragen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          ausgang_id: string | null;
          einschaetzung: string | null;
          entschieden_am: string | null;
          entschieden_von: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          faellig_am: string;
          geaendert_am: string;
          geloescht_am: string | null;
          geprueft_am: string | null;
          grund: string | null;
          id: string;
          kontakt_id: string;
          mandant: string;
          ohne_ki: boolean;
          projekt_id: string | null;
          status: string;
          verworfen_grund: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          ausgang_id?: string | null;
          einschaetzung?: string | null;
          entschieden_am?: string | null;
          entschieden_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          faellig_am: string;
          geaendert_am?: string;
          geloescht_am?: string | null;
          geprueft_am?: string | null;
          grund?: string | null;
          id?: string;
          kontakt_id: string;
          mandant?: string;
          ohne_ki?: boolean;
          projekt_id?: string | null;
          status?: string;
          verworfen_grund?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          ausgang_id?: string | null;
          einschaetzung?: string | null;
          entschieden_am?: string | null;
          entschieden_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          faellig_am?: string;
          geaendert_am?: string;
          geloescht_am?: string | null;
          geprueft_am?: string | null;
          grund?: string | null;
          id?: string;
          kontakt_id?: string;
          mandant?: string;
          ohne_ki?: boolean;
          projekt_id?: string | null;
          status?: string;
          verworfen_grund?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "bewertungsanfragen_ausgang_id_fkey";
            columns: ["ausgang_id"];
            isOneToOne: false;
            referencedRelation: "ausgang_ansicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_ausgang_id_fkey";
            columns: ["ausgang_id"];
            isOneToOne: false;
            referencedRelation: "ausgangskorb";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_entschieden_von_fkey";
            columns: ["entschieden_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_entschieden_von_fkey";
            columns: ["entschieden_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "bewertungsanfragen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: true;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: true;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: true;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: true;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: true;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: true;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: true;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: true;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
        ];
      };
      dokument_fassungen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          annahme_bis: string | null;
          art: string;
          bezug_id: string;
          bezug_tabelle: string;
          bytes: number | null;
          erstellt_am: string;
          erstellt_von: string | null;
          fassung: number;
          freigegeben_am: string | null;
          freigegeben_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          mandant: string;
          sha256: string | null;
          speicher_pfad: string | null;
          titel: string | null;
          zurueckgezogen_am: string | null;
          zurueckgezogen_grund: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          annahme_bis?: string | null;
          art: string;
          bezug_id: string;
          bezug_tabelle: string;
          bytes?: number | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fassung: number;
          freigegeben_am?: string | null;
          freigegeben_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          sha256?: string | null;
          speicher_pfad?: string | null;
          titel?: string | null;
          zurueckgezogen_am?: string | null;
          zurueckgezogen_grund?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          annahme_bis?: string | null;
          art?: string;
          bezug_id?: string;
          bezug_tabelle?: string;
          bytes?: number | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fassung?: number;
          freigegeben_am?: string | null;
          freigegeben_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          sha256?: string | null;
          speicher_pfad?: string | null;
          titel?: string | null;
          zurueckgezogen_am?: string | null;
          zurueckgezogen_grund?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "dokument_fassungen_freigegeben_von_fkey";
            columns: ["freigegeben_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "dokument_fassungen_freigegeben_von_fkey";
            columns: ["freigegeben_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "dokument_fassungen_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
        ];
      };
      dokumente: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          bezug_id: string | null;
          bezug_tabelle: string | null;
          bytes: number | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          hochgeladen_am: string | null;
          hochgeladen_von: string | null;
          id: string;
          kategorie: string | null;
          mandant: string;
          mime_typ: string | null;
          name: string;
          ordner: string | null;
          sharepoint_pfad: string | null;
          sharepoint_status: Json | null;
          sharepoint_url: string | null;
          speicher: string;
          speicher_pfad: string | null;
          werbung_titel: boolean;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bezug_id?: string | null;
          bezug_tabelle?: string | null;
          bytes?: number | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          hochgeladen_am?: string | null;
          hochgeladen_von?: string | null;
          id?: string;
          kategorie?: string | null;
          mandant?: string;
          mime_typ?: string | null;
          name: string;
          ordner?: string | null;
          sharepoint_pfad?: string | null;
          sharepoint_status?: Json | null;
          sharepoint_url?: string | null;
          speicher: string;
          speicher_pfad?: string | null;
          werbung_titel?: boolean;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bezug_id?: string | null;
          bezug_tabelle?: string | null;
          bytes?: number | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          hochgeladen_am?: string | null;
          hochgeladen_von?: string | null;
          id?: string;
          kategorie?: string | null;
          mandant?: string;
          mime_typ?: string | null;
          name?: string;
          ordner?: string | null;
          sharepoint_pfad?: string | null;
          sharepoint_status?: Json | null;
          sharepoint_url?: string | null;
          speicher?: string;
          speicher_pfad?: string | null;
          werbung_titel?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "dokumente_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
        ];
      };
      eingangsrechnungen: {
        Row: {
          abaninja_ausgang_id: string | null;
          abaninja_uuid: string | null;
          abgelehnt_grund: string | null;
          abgelehnt_von: string | null;
          ablage_fehler: string | null;
          ablage_item_id: string | null;
          ablage_jahr_ist: number | null;
          ablage_name: string | null;
          ablage_url: string | null;
          ablage_versucht_am: string | null;
          alt_daten: Json | null;
          alt_id: string | null;
          bestellung_id: string | null;
          betrag_rappen: number;
          bezahlt_am: string | null;
          datum: string | null;
          dokument_id: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          faellig_am: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          grund: string | null;
          hochgeladen_von: string | null;
          iban: string | null;
          id: string;
          kreditor_zahlung_id: string | null;
          lieferant: string;
          lieferant_id: string | null;
          mandant: string;
          mwst_rappen: number | null;
          nummer: string | null;
          offen_rappen: number | null;
          periode_bis: string | null;
          periode_von: string | null;
          projekt_id: string | null;
          quelle: string;
          referenz: string | null;
          skonto_bis: string | null;
          skonto_prozent: number | null;
          status: string;
          text: string | null;
          visum_gl_am: string | null;
          visum_gl_bemerkung: string | null;
          visum_gl_noetig: boolean;
          visum_gl_von: string | null;
          visum_pl_am: string | null;
          visum_pl_bemerkung: string | null;
          visum_pl_person_id: string | null;
          visum_pl_von: string | null;
        };
        ComputedFields: never;
        Insert: {
          abaninja_ausgang_id?: string | null;
          abaninja_uuid?: string | null;
          abgelehnt_grund?: string | null;
          abgelehnt_von?: string | null;
          ablage_fehler?: string | null;
          ablage_item_id?: string | null;
          ablage_jahr_ist?: number | null;
          ablage_name?: string | null;
          ablage_url?: string | null;
          ablage_versucht_am?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          bestellung_id?: string | null;
          betrag_rappen: number;
          bezahlt_am?: string | null;
          datum?: string | null;
          dokument_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          faellig_am?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          grund?: string | null;
          hochgeladen_von?: string | null;
          iban?: string | null;
          id?: string;
          kreditor_zahlung_id?: string | null;
          lieferant: string;
          lieferant_id?: string | null;
          mandant?: string;
          mwst_rappen?: number | null;
          nummer?: string | null;
          offen_rappen?: number | null;
          periode_bis?: string | null;
          periode_von?: string | null;
          projekt_id?: string | null;
          quelle?: string;
          referenz?: string | null;
          skonto_bis?: string | null;
          skonto_prozent?: number | null;
          status?: string;
          text?: string | null;
          visum_gl_am?: string | null;
          visum_gl_bemerkung?: string | null;
          visum_gl_noetig?: boolean;
          visum_gl_von?: string | null;
          visum_pl_am?: string | null;
          visum_pl_bemerkung?: string | null;
          visum_pl_person_id?: string | null;
          visum_pl_von?: string | null;
        };
        Update: {
          abaninja_ausgang_id?: string | null;
          abaninja_uuid?: string | null;
          abgelehnt_grund?: string | null;
          abgelehnt_von?: string | null;
          ablage_fehler?: string | null;
          ablage_item_id?: string | null;
          ablage_jahr_ist?: number | null;
          ablage_name?: string | null;
          ablage_url?: string | null;
          ablage_versucht_am?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          bestellung_id?: string | null;
          betrag_rappen?: number;
          bezahlt_am?: string | null;
          datum?: string | null;
          dokument_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          faellig_am?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          grund?: string | null;
          hochgeladen_von?: string | null;
          iban?: string | null;
          id?: string;
          kreditor_zahlung_id?: string | null;
          lieferant?: string;
          lieferant_id?: string | null;
          mandant?: string;
          mwst_rappen?: number | null;
          nummer?: string | null;
          offen_rappen?: number | null;
          periode_bis?: string | null;
          periode_von?: string | null;
          projekt_id?: string | null;
          quelle?: string;
          referenz?: string | null;
          skonto_bis?: string | null;
          skonto_prozent?: number | null;
          status?: string;
          text?: string | null;
          visum_gl_am?: string | null;
          visum_gl_bemerkung?: string | null;
          visum_gl_noetig?: boolean;
          visum_gl_von?: string | null;
          visum_pl_am?: string | null;
          visum_pl_bemerkung?: string | null;
          visum_pl_person_id?: string | null;
          visum_pl_von?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "eingangsrechnungen_abaninja_ausgang_id_fkey";
            columns: ["abaninja_ausgang_id"];
            isOneToOne: false;
            referencedRelation: "ausgang_ansicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_abaninja_ausgang_id_fkey";
            columns: ["abaninja_ausgang_id"];
            isOneToOne: false;
            referencedRelation: "ausgangskorb";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_abgelehnt_von_fkey";
            columns: ["abgelehnt_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_abgelehnt_von_fkey";
            columns: ["abgelehnt_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_bestellung_id_fkey";
            columns: ["bestellung_id"];
            isOneToOne: false;
            referencedRelation: "bestellungen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_bestellung_id_fkey";
            columns: ["bestellung_id"];
            isOneToOne: false;
            referencedRelation: "bestellungen_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_dokument_id_fkey";
            columns: ["dokument_id"];
            isOneToOne: false;
            referencedRelation: "dokumente";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_hochgeladen_von_fkey";
            columns: ["hochgeladen_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_hochgeladen_von_fkey";
            columns: ["hochgeladen_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_kreditor_zahlung_id_fkey";
            columns: ["kreditor_zahlung_id"];
            isOneToOne: true;
            referencedRelation: "kreditor_zahlungen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_lieferant_id_fkey";
            columns: ["lieferant_id"];
            isOneToOne: false;
            referencedRelation: "lieferanten";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_lieferant_id_fkey";
            columns: ["lieferant_id"];
            isOneToOne: false;
            referencedRelation: "lieferanten_kennzahlen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "eingangsrechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_visum_gl_von_fkey";
            columns: ["visum_gl_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_visum_gl_von_fkey";
            columns: ["visum_gl_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_visum_pl_person_id_fkey";
            columns: ["visum_pl_person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_visum_pl_person_id_fkey";
            columns: ["visum_pl_person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_visum_pl_von_fkey";
            columns: ["visum_pl_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_visum_pl_von_fkey";
            columns: ["visum_pl_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      einkauf_reklamationen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          antwort: string | null;
          beschreibung: string | null;
          bestellung_id: string;
          erledigt_am: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          gemeldet_am: string | null;
          grund: string;
          id: string;
          loesung: string | null;
          menge: number | null;
          position_id: string | null;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          antwort?: string | null;
          beschreibung?: string | null;
          bestellung_id: string;
          erledigt_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gemeldet_am?: string | null;
          grund: string;
          id?: string;
          loesung?: string | null;
          menge?: number | null;
          position_id?: string | null;
          status?: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          antwort?: string | null;
          beschreibung?: string | null;
          bestellung_id?: string;
          erledigt_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gemeldet_am?: string | null;
          grund?: string;
          id?: string;
          loesung?: string | null;
          menge?: number | null;
          position_id?: string | null;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "einkauf_reklamationen_bestellung_id_fkey";
            columns: ["bestellung_id"];
            isOneToOne: false;
            referencedRelation: "bestellungen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "einkauf_reklamationen_bestellung_id_fkey";
            columns: ["bestellung_id"];
            isOneToOne: false;
            referencedRelation: "bestellungen_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "einkauf_reklamationen_position_id_fkey";
            columns: ["position_id"];
            isOneToOne: false;
            referencedRelation: "bestellpositionen";
            referencedColumns: ["id"];
          },
        ];
      };
      einladungen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          eingeladen_von: string | null;
          email: string;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          gueltig_bis: string | null;
          id: string;
          name: string | null;
          person_id: string | null;
          verwendet_am: string | null;
          widerrufen_am: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          eingeladen_von?: string | null;
          email: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gueltig_bis?: string | null;
          id?: string;
          name?: string | null;
          person_id?: string | null;
          verwendet_am?: string | null;
          widerrufen_am?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          eingeladen_von?: string | null;
          email?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gueltig_bis?: string | null;
          id?: string;
          name?: string | null;
          person_id?: string | null;
          verwendet_am?: string | null;
          widerrufen_am?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "einladungen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "einladungen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      einsaetze: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          art: string;
          bis: string;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          mandant: string;
          notiz: string | null;
          personen: string[];
          projekt_id: string;
          subunternehmer_id: string | null;
          taetigkeiten: string[];
          team: string[];
          von: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          bis: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          notiz?: string | null;
          personen?: string[];
          projekt_id: string;
          subunternehmer_id?: string | null;
          taetigkeiten?: string[];
          team?: string[];
          von: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          bis?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          notiz?: string | null;
          personen?: string[];
          projekt_id?: string;
          subunternehmer_id?: string | null;
          taetigkeiten?: string[];
          team?: string[];
          von?: string;
        };
        Relationships: [
          {
            foreignKeyName: "einsaetze_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "einsaetze_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "einsaetze_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "einsaetze_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "einsaetze_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "einsaetze_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "einsaetze_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "einsaetze_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "einsaetze_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "einsaetze_subunternehmer_id_fkey";
            columns: ["subunternehmer_id"];
            isOneToOne: false;
            referencedRelation: "subunternehmer";
            referencedColumns: ["id"];
          },
        ];
      };
      einstellungen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          schluessel: string;
          wert: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          schluessel: string;
          wert?: NonNullable<Json>;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          schluessel?: string;
          wert?: NonNullable<Json>;
        };
        Relationships: [];
      };
      empfehlungen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          ausbezahlt_am: string | null;
          dank_ausgang_id: string | null;
          empfehler_id: string;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          gutschrift_am: string | null;
          gutschrift_rappen: number | null;
          id: string;
          mandant: string;
          notiz: string | null;
          projekt_id: string | null;
          status: string;
          verkaufschance_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          ausbezahlt_am?: string | null;
          dank_ausgang_id?: string | null;
          empfehler_id: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gutschrift_am?: string | null;
          gutschrift_rappen?: number | null;
          id?: string;
          mandant?: string;
          notiz?: string | null;
          projekt_id?: string | null;
          status?: string;
          verkaufschance_id?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          ausbezahlt_am?: string | null;
          dank_ausgang_id?: string | null;
          empfehler_id?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gutschrift_am?: string | null;
          gutschrift_rappen?: number | null;
          id?: string;
          mandant?: string;
          notiz?: string | null;
          projekt_id?: string | null;
          status?: string;
          verkaufschance_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "empfehlungen_dank_ausgang_id_fkey";
            columns: ["dank_ausgang_id"];
            isOneToOne: false;
            referencedRelation: "ausgang_ansicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "empfehlungen_dank_ausgang_id_fkey";
            columns: ["dank_ausgang_id"];
            isOneToOne: false;
            referencedRelation: "ausgangskorb";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "empfehlungen_empfehler_id_fkey";
            columns: ["empfehler_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "empfehlungen_empfehler_id_fkey";
            columns: ["empfehler_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "empfehlungen_empfehler_id_fkey";
            columns: ["empfehler_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "empfehlungen_empfehler_id_fkey";
            columns: ["empfehler_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "empfehlungen_empfehler_id_fkey";
            columns: ["empfehler_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "empfehlungen_empfehler_id_fkey";
            columns: ["empfehler_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "empfehlungen_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "empfehlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "empfehlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "empfehlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "empfehlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "empfehlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "empfehlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "empfehlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "empfehlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "empfehlungen_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: true;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "empfehlungen_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: true;
            referencedRelation: "verkaufschancen";
            referencedColumns: ["id"];
          },
        ];
      };
      erwartete_eingaenge: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          betrag_rappen: number | null;
          eingang_am: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          erwartet_am: string | null;
          firma_id: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          geprueft: boolean;
          id: string;
          kunde: string;
          mandant: string;
          projekt_id: string | null;
          quelle: string | null;
          status: string;
          text: string | null;
          wahrscheinlichkeit: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          betrag_rappen?: number | null;
          eingang_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          erwartet_am?: string | null;
          firma_id?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          geprueft?: boolean;
          id?: string;
          kunde: string;
          mandant?: string;
          projekt_id?: string | null;
          quelle?: string | null;
          status?: string;
          text?: string | null;
          wahrscheinlichkeit?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          betrag_rappen?: number | null;
          eingang_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          erwartet_am?: string | null;
          firma_id?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          geprueft?: boolean;
          id?: string;
          kunde?: string;
          mandant?: string;
          projekt_id?: string | null;
          quelle?: string | null;
          status?: string;
          text?: string | null;
          wahrscheinlichkeit?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "erwartete_eingaenge_firma_id_fkey";
            columns: ["firma_id"];
            isOneToOne: false;
            referencedRelation: "firmen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "erwartete_eingaenge_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "erwartete_eingaenge_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "erwartete_eingaenge_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "erwartete_eingaenge_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "erwartete_eingaenge_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "erwartete_eingaenge_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "erwartete_eingaenge_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "erwartete_eingaenge_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "erwartete_eingaenge_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
        ];
      };
      eturnity_eingang: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          daten: NonNullable<Json>;
          empfangen_am: string;
          ereignis: string | null;
          erledigt_am: string | null;
          erledigt_von: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          eturnity_id: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          mandant: string;
          offerte_id: string | null;
          offertnummer: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          daten?: NonNullable<Json>;
          empfangen_am?: string;
          ereignis?: string | null;
          erledigt_am?: string | null;
          erledigt_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          eturnity_id?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          offerte_id?: string | null;
          offertnummer?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          daten?: NonNullable<Json>;
          empfangen_am?: string;
          ereignis?: string | null;
          erledigt_am?: string | null;
          erledigt_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          eturnity_id?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          offerte_id?: string | null;
          offertnummer?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "eturnity_eingang_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "eturnity_eingang_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "eturnity_eingang_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["offerte_id"];
          },
          {
            foreignKeyName: "eturnity_eingang_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["id"];
          },
        ];
      };
      fahrzeuge: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          anhaengelast_kg: number | null;
          art: string;
          ausser_betrieb: boolean;
          ausweis: string | null;
          bezeichnung: string;
          erste_inverkehrsetzung: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          fahrgestell_nr: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          gesamtgewicht_kg: number | null;
          id: string;
          jahrgang: number | null;
          kaufdatum: string | null;
          kaufpreis_rappen: number | null;
          kennzeichen: string;
          km_stand: number | null;
          km_stand_am: string | null;
          leasing_beginn: string | null;
          leasing_bis: string | null;
          leasing_km_jahr: number | null;
          leasing_mehr_km_rappen: number | null;
          leasing_rate_rappen: number | null;
          leasing_vertrag: string | null;
          leasinggeber: string | null;
          mandant: string;
          marke_modell: string | null;
          naechste_mfk: string | null;
          naechster_reifenwechsel: string | null;
          naechster_service: string | null;
          notiz: string | null;
          nutzlast_kg: number | null;
          person_id: string | null;
          praemie_rappen: number | null;
          reifen: string | null;
          schaden_telefon: string | null;
          schluessel: string | null;
          selbstbehalt_rappen: number | null;
          service_km: number | null;
          stammnummer: string | null;
          standort_id: string | null;
          tankkarte: string | null;
          treibstoff: string | null;
          verkehrssteuer_rappen: number | null;
          versicherung: string | null;
          versicherung_deckung: string | null;
          versicherung_police: string | null;
          vignette_bis: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          anhaengelast_kg?: number | null;
          art?: string;
          ausser_betrieb?: boolean;
          ausweis?: string | null;
          bezeichnung: string;
          erste_inverkehrsetzung?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fahrgestell_nr?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gesamtgewicht_kg?: number | null;
          id?: string;
          jahrgang?: number | null;
          kaufdatum?: string | null;
          kaufpreis_rappen?: number | null;
          kennzeichen: string;
          km_stand?: number | null;
          km_stand_am?: string | null;
          leasing_beginn?: string | null;
          leasing_bis?: string | null;
          leasing_km_jahr?: number | null;
          leasing_mehr_km_rappen?: number | null;
          leasing_rate_rappen?: number | null;
          leasing_vertrag?: string | null;
          leasinggeber?: string | null;
          mandant?: string;
          marke_modell?: string | null;
          naechste_mfk?: string | null;
          naechster_reifenwechsel?: string | null;
          naechster_service?: string | null;
          notiz?: string | null;
          nutzlast_kg?: number | null;
          person_id?: string | null;
          praemie_rappen?: number | null;
          reifen?: string | null;
          schaden_telefon?: string | null;
          schluessel?: string | null;
          selbstbehalt_rappen?: number | null;
          service_km?: number | null;
          stammnummer?: string | null;
          standort_id?: string | null;
          tankkarte?: string | null;
          treibstoff?: string | null;
          verkehrssteuer_rappen?: number | null;
          versicherung?: string | null;
          versicherung_deckung?: string | null;
          versicherung_police?: string | null;
          vignette_bis?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          anhaengelast_kg?: number | null;
          art?: string;
          ausser_betrieb?: boolean;
          ausweis?: string | null;
          bezeichnung?: string;
          erste_inverkehrsetzung?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fahrgestell_nr?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gesamtgewicht_kg?: number | null;
          id?: string;
          jahrgang?: number | null;
          kaufdatum?: string | null;
          kaufpreis_rappen?: number | null;
          kennzeichen?: string;
          km_stand?: number | null;
          km_stand_am?: string | null;
          leasing_beginn?: string | null;
          leasing_bis?: string | null;
          leasing_km_jahr?: number | null;
          leasing_mehr_km_rappen?: number | null;
          leasing_rate_rappen?: number | null;
          leasing_vertrag?: string | null;
          leasinggeber?: string | null;
          mandant?: string;
          marke_modell?: string | null;
          naechste_mfk?: string | null;
          naechster_reifenwechsel?: string | null;
          naechster_service?: string | null;
          notiz?: string | null;
          nutzlast_kg?: number | null;
          person_id?: string | null;
          praemie_rappen?: number | null;
          reifen?: string | null;
          schaden_telefon?: string | null;
          schluessel?: string | null;
          selbstbehalt_rappen?: number | null;
          service_km?: number | null;
          stammnummer?: string | null;
          standort_id?: string | null;
          tankkarte?: string | null;
          treibstoff?: string | null;
          verkehrssteuer_rappen?: number | null;
          versicherung?: string | null;
          versicherung_deckung?: string | null;
          versicherung_police?: string | null;
          vignette_bis?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "fahrzeuge_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "fahrzeuge_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "fahrzeuge_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fahrzeuge_standort_id_fkey";
            columns: ["standort_id"];
            isOneToOne: false;
            referencedRelation: "standorte";
            referencedColumns: ["id"];
          },
        ];
      };
      finanz_einstellungen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          mandant: string;
          schluessel: string;
          wert: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          schluessel: string;
          wert: NonNullable<Json>;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          schluessel?: string;
          wert?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "finanz_einstellungen_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
        ];
      };
      finanz_konten: {
        Row: {
          aktiv: boolean;
          alt_daten: Json | null;
          alt_id: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          firma_id: string;
          geaendert_am: string;
          geloescht_am: string | null;
          iban: string | null;
          id: string;
          mandant: string;
          name: string;
          notiz: string | null;
          reihenfolge: number;
          stand_am: string | null;
          stand_rappen: number | null;
        };
        ComputedFields: never;
        Insert: {
          aktiv?: boolean;
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          firma_id: string;
          geaendert_am?: string;
          geloescht_am?: string | null;
          iban?: string | null;
          id?: string;
          mandant?: string;
          name: string;
          notiz?: string | null;
          reihenfolge?: number;
          stand_am?: string | null;
          stand_rappen?: number | null;
        };
        Update: {
          aktiv?: boolean;
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          firma_id?: string;
          geaendert_am?: string;
          geloescht_am?: string | null;
          iban?: string | null;
          id?: string;
          mandant?: string;
          name?: string;
          notiz?: string | null;
          reihenfolge?: number;
          stand_am?: string | null;
          stand_rappen?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "finanz_konten_firma_id_fkey";
            columns: ["firma_id"];
            isOneToOne: false;
            referencedRelation: "firmen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "finanz_konten_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
        ];
      };
      firmen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          bank: string | null;
          email: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          iban: string | null;
          id: string;
          kuerzel: string;
          mandant: string;
          mwst_nr: string | null;
          name: string;
          ort: string | null;
          plz: string | null;
          sprache: string;
          strasse: string | null;
          telefon: string | null;
          uid_nr: string | null;
          zahlungsfrist_tage: number;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bank?: string | null;
          email?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          iban?: string | null;
          id?: string;
          kuerzel: string;
          mandant?: string;
          mwst_nr?: string | null;
          name: string;
          ort?: string | null;
          plz?: string | null;
          sprache: string;
          strasse?: string | null;
          telefon?: string | null;
          uid_nr?: string | null;
          zahlungsfrist_tage?: number;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bank?: string | null;
          email?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          iban?: string | null;
          id?: string;
          kuerzel?: string;
          mandant?: string;
          mwst_nr?: string | null;
          name?: string;
          ort?: string | null;
          plz?: string | null;
          sprache?: string;
          strasse?: string | null;
          telefon?: string | null;
          uid_nr?: string | null;
          zahlungsfrist_tage?: number;
        };
        Relationships: [
          {
            foreignKeyName: "firmen_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
        ];
      };
      firmen_nachweise: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          art: string;
          ausgestellt_am: string;
          datei_pfad: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          firma_id: string;
          geaendert_am: string;
          geloescht_am: string | null;
          gueltig_bis: string;
          id: string;
          notiz: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art: string;
          ausgestellt_am: string;
          datei_pfad?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          firma_id: string;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gueltig_bis: string;
          id?: string;
          notiz?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          ausgestellt_am?: string;
          datei_pfad?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          firma_id?: string;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gueltig_bis?: string;
          id?: string;
          notiz?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "firmen_nachweise_firma_id_fkey";
            columns: ["firma_id"];
            isOneToOne: false;
            referencedRelation: "firmen";
            referencedColumns: ["id"];
          },
        ];
      };
      firmenkarte_buchungen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          betrag_rappen: number;
          datei: string | null;
          datum: string;
          erledigt_am: string | null;
          erledigt_grund: string | null;
          erledigt_von: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          karte: string | null;
          nachgefordert_am: string | null;
          person_id: string | null;
          schluessel: string;
          spese_id: string | null;
          text: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          betrag_rappen: number;
          datei?: string | null;
          datum: string;
          erledigt_am?: string | null;
          erledigt_grund?: string | null;
          erledigt_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          karte?: string | null;
          nachgefordert_am?: string | null;
          person_id?: string | null;
          schluessel: string;
          spese_id?: string | null;
          text?: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          betrag_rappen?: number;
          datei?: string | null;
          datum?: string;
          erledigt_am?: string | null;
          erledigt_grund?: string | null;
          erledigt_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          karte?: string | null;
          nachgefordert_am?: string | null;
          person_id?: string | null;
          schluessel?: string;
          spese_id?: string | null;
          text?: string;
        };
        Relationships: [
          {
            foreignKeyName: "firmenkarte_buchungen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "firmenkarte_buchungen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "firmenkarte_buchungen_spese_id_fkey";
            columns: ["spese_id"];
            isOneToOne: false;
            referencedRelation: "spesen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "firmenkarte_buchungen_spese_id_fkey";
            columns: ["spese_id"];
            isOneToOne: false;
            referencedRelation: "spesen_liste";
            referencedColumns: ["id"];
          },
        ];
      };
      fixkosten: {
        Row: {
          ab: string | null;
          aktiv: boolean;
          alt_daten: Json | null;
          alt_id: string | null;
          betrag_rappen: number;
          bezeichnung: string;
          bis: string | null;
          detail: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          firma_id: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          gruppe: string | null;
          id: string;
          konto: string | null;
          mandant: string;
          notiz: string | null;
          quelle: string | null;
          rhythmus: string;
          standort: string | null;
          start_monat: string | null;
          tag: number | null;
        };
        ComputedFields: never;
        Insert: {
          ab?: string | null;
          aktiv?: boolean;
          alt_daten?: Json | null;
          alt_id?: string | null;
          betrag_rappen: number;
          bezeichnung: string;
          bis?: string | null;
          detail?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          firma_id?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gruppe?: string | null;
          id?: string;
          konto?: string | null;
          mandant?: string;
          notiz?: string | null;
          quelle?: string | null;
          rhythmus: string;
          standort?: string | null;
          start_monat?: string | null;
          tag?: number | null;
        };
        Update: {
          ab?: string | null;
          aktiv?: boolean;
          alt_daten?: Json | null;
          alt_id?: string | null;
          betrag_rappen?: number;
          bezeichnung?: string;
          bis?: string | null;
          detail?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          firma_id?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gruppe?: string | null;
          id?: string;
          konto?: string | null;
          mandant?: string;
          notiz?: string | null;
          quelle?: string | null;
          rhythmus?: string;
          standort?: string | null;
          start_monat?: string | null;
          tag?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "fixkosten_firma_id_fkey";
            columns: ["firma_id"];
            isOneToOne: false;
            referencedRelation: "firmen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fixkosten_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
        ];
      };
      garantiefaelle: {
        Row: {
          abgeschlossen_am: string | null;
          alt_daten: Json | null;
          alt_id: string | null;
          anlage_id: string | null;
          eingeschickt_am: string | null;
          ersatz_am: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          gemeldet_am: string | null;
          gutschrift_rappen: number | null;
          hersteller: string;
          id: string;
          komponente: string;
          mandant: string;
          notiz: string | null;
          rma_nummer: string | null;
          seriennummer: string | null;
          service_fall_id: string | null;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          abgeschlossen_am?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          anlage_id?: string | null;
          eingeschickt_am?: string | null;
          ersatz_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gemeldet_am?: string | null;
          gutschrift_rappen?: number | null;
          hersteller: string;
          id?: string;
          komponente: string;
          mandant?: string;
          notiz?: string | null;
          rma_nummer?: string | null;
          seriennummer?: string | null;
          service_fall_id?: string | null;
          status?: string;
        };
        Update: {
          abgeschlossen_am?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          anlage_id?: string | null;
          eingeschickt_am?: string | null;
          ersatz_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gemeldet_am?: string | null;
          gutschrift_rappen?: number | null;
          hersteller?: string;
          id?: string;
          komponente?: string;
          mandant?: string;
          notiz?: string | null;
          rma_nummer?: string | null;
          seriennummer?: string | null;
          service_fall_id?: string | null;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "garantiefaelle_anlage_id_fkey";
            columns: ["anlage_id"];
            isOneToOne: false;
            referencedRelation: "anlagen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "garantiefaelle_anlage_id_fkey";
            columns: ["anlage_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["anlage_id"];
          },
          {
            foreignKeyName: "garantiefaelle_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "garantiefaelle_service_fall_id_fkey";
            columns: ["service_fall_id"];
            isOneToOne: false;
            referencedRelation: "service_faelle";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "garantiefaelle_service_fall_id_fkey";
            columns: ["service_fall_id"];
            isOneToOne: false;
            referencedRelation: "service_termine";
            referencedColumns: ["id"];
          },
        ];
      };
      geraete: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          art: string;
          ausgemustert_am: string | null;
          ausgemustert_grund: string | null;
          bezeichnung: string;
          erstellt_am: string;
          erstellt_von: string | null;
          fahrzeug_id: string | null;
          garantie_bis: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          hersteller: string | null;
          id: string;
          inventar_nr: string | null;
          kaufdatum: string | null;
          kaufpreis_rappen: number | null;
          lieferant: string | null;
          naechste_pruefung: string | null;
          notiz: string | null;
          person_id: string | null;
          pruef_monate: number | null;
          pruefstelle: string | null;
          serien_nr: string | null;
          standort_id: string | null;
          uebernommen_am: string | null;
          zurueck_bis: string | null;
          zustand: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art: string;
          ausgemustert_am?: string | null;
          ausgemustert_grund?: string | null;
          bezeichnung: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fahrzeug_id?: string | null;
          garantie_bis?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          hersteller?: string | null;
          id?: string;
          inventar_nr?: string | null;
          kaufdatum?: string | null;
          kaufpreis_rappen?: number | null;
          lieferant?: string | null;
          naechste_pruefung?: string | null;
          notiz?: string | null;
          person_id?: string | null;
          pruef_monate?: number | null;
          pruefstelle?: string | null;
          serien_nr?: string | null;
          standort_id?: string | null;
          uebernommen_am?: string | null;
          zurueck_bis?: string | null;
          zustand?: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          ausgemustert_am?: string | null;
          ausgemustert_grund?: string | null;
          bezeichnung?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fahrzeug_id?: string | null;
          garantie_bis?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          hersteller?: string | null;
          id?: string;
          inventar_nr?: string | null;
          kaufdatum?: string | null;
          kaufpreis_rappen?: number | null;
          lieferant?: string | null;
          naechste_pruefung?: string | null;
          notiz?: string | null;
          person_id?: string | null;
          pruef_monate?: number | null;
          pruefstelle?: string | null;
          serien_nr?: string | null;
          standort_id?: string | null;
          uebernommen_am?: string | null;
          zurueck_bis?: string | null;
          zustand?: string;
        };
        Relationships: [
          {
            foreignKeyName: "geraete_fahrzeug_id_fkey";
            columns: ["fahrzeug_id"];
            isOneToOne: false;
            referencedRelation: "fahrzeuge";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "geraete_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "geraete_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "geraete_standort_id_fkey";
            columns: ["standort_id"];
            isOneToOne: false;
            referencedRelation: "standorte";
            referencedColumns: ["id"];
          },
        ];
      };
      gespeicherte_ansichten: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          bereich: string;
          einstellungen: NonNullable<Json>;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          geteilt: boolean;
          id: string;
          name: string;
          person_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bereich: string;
          einstellungen?: NonNullable<Json>;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          geteilt?: boolean;
          id?: string;
          name: string;
          person_id?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bereich?: string;
          einstellungen?: NonNullable<Json>;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          geteilt?: boolean;
          id?: string;
          name?: string;
          person_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "gespeicherte_ansichten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "gespeicherte_ansichten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      grossprojekte: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          angereichert_am: string | null;
          anreicherung: string | null;
          ansprechperson: Json | null;
          art: string | null;
          ausschluss: string | null;
          ausschreibung_id: string | null;
          bauherr: string | null;
          bauherr_art: string | null;
          baujahr: number | null;
          beschreibung: string | null;
          besichtigung: NonNullable<Json>;
          dach_klasse: number | null;
          dachflaeche_m2: number | null;
          egid: string | null;
          egrid: string | null;
          eignung: NonNullable<Json>;
          entschieden_am: string | null;
          entschieden_von: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          fahrzeit_min: number | null;
          geaendert_am: string;
          geloescht_am: string | null;
          gemeinde: string | null;
          gemeldet_am: string | null;
          geschosse: number | null;
          geschuetzt: boolean;
          grund: string | null;
          grundflaeche_m2: number | null;
          heizung: string | null;
          heizung_jahr: number | null;
          heizungsersatz: boolean;
          id: string;
          kanton: string | null;
          kontakte: NonNullable<Json>;
          lage_e: number | null;
          lage_n: number | null;
          mandant: string;
          naechster_schritt: string | null;
          naechster_schritt_am: string | null;
          notiz: string | null;
          nummer: string | null;
          nutzung: string | null;
          parzelle: string | null;
          plz: string | null;
          punkte: number;
          punkte_details: NonNullable<Json>;
          pv_bestand_kw: number | null;
          pv_geprueft_am: string | null;
          quell_id: string | null;
          quell_url: string;
          quelle: string;
          recherche: Json | null;
          recherche_am: string | null;
          recherche_stand: string | null;
          rechnung: NonNullable<Json>;
          schaetzung: NonNullable<Json>;
          schritt_gemeldet_am: string | null;
          sprache: string;
          stand: string;
          standort_id: string | null;
          strasse: string | null;
          stromertrag_kwh: number | null;
          stufe: string | null;
          stufe_seit: string | null;
          titel: string;
          unterlagen: NonNullable<Json>;
          verantwortlich_id: string | null;
          verkaufschance_id: string | null;
          vertrag_am: string | null;
          vertrag_kwp: number | null;
          waermeleistung_kw: number | null;
          wiedervorlage_am: string | null;
          wohnungen: number | null;
          youdera: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          angereichert_am?: string | null;
          anreicherung?: string | null;
          ansprechperson?: Json | null;
          art?: string | null;
          ausschluss?: string | null;
          ausschreibung_id?: string | null;
          bauherr?: string | null;
          bauherr_art?: string | null;
          baujahr?: number | null;
          beschreibung?: string | null;
          besichtigung?: NonNullable<Json>;
          dach_klasse?: number | null;
          dachflaeche_m2?: number | null;
          egid?: string | null;
          egrid?: string | null;
          eignung?: NonNullable<Json>;
          entschieden_am?: string | null;
          entschieden_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fahrzeit_min?: number | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gemeinde?: string | null;
          gemeldet_am?: string | null;
          geschosse?: number | null;
          geschuetzt?: boolean;
          grund?: string | null;
          grundflaeche_m2?: number | null;
          heizung?: string | null;
          heizung_jahr?: number | null;
          heizungsersatz?: boolean;
          id?: string;
          kanton?: string | null;
          kontakte?: NonNullable<Json>;
          lage_e?: number | null;
          lage_n?: number | null;
          mandant?: string;
          naechster_schritt?: string | null;
          naechster_schritt_am?: string | null;
          notiz?: string | null;
          nummer?: string | null;
          nutzung?: string | null;
          parzelle?: string | null;
          plz?: string | null;
          punkte?: number;
          punkte_details?: NonNullable<Json>;
          pv_bestand_kw?: number | null;
          pv_geprueft_am?: string | null;
          quell_id?: string | null;
          quell_url: string;
          quelle?: string;
          recherche?: Json | null;
          recherche_am?: string | null;
          recherche_stand?: string | null;
          rechnung?: NonNullable<Json>;
          schaetzung?: NonNullable<Json>;
          schritt_gemeldet_am?: string | null;
          sprache?: string;
          stand?: string;
          standort_id?: string | null;
          strasse?: string | null;
          stromertrag_kwh?: number | null;
          stufe?: string | null;
          stufe_seit?: string | null;
          titel: string;
          unterlagen?: NonNullable<Json>;
          verantwortlich_id?: string | null;
          verkaufschance_id?: string | null;
          vertrag_am?: string | null;
          vertrag_kwp?: number | null;
          waermeleistung_kw?: number | null;
          wiedervorlage_am?: string | null;
          wohnungen?: number | null;
          youdera?: NonNullable<Json>;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          angereichert_am?: string | null;
          anreicherung?: string | null;
          ansprechperson?: Json | null;
          art?: string | null;
          ausschluss?: string | null;
          ausschreibung_id?: string | null;
          bauherr?: string | null;
          bauherr_art?: string | null;
          baujahr?: number | null;
          beschreibung?: string | null;
          besichtigung?: NonNullable<Json>;
          dach_klasse?: number | null;
          dachflaeche_m2?: number | null;
          egid?: string | null;
          egrid?: string | null;
          eignung?: NonNullable<Json>;
          entschieden_am?: string | null;
          entschieden_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fahrzeit_min?: number | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gemeinde?: string | null;
          gemeldet_am?: string | null;
          geschosse?: number | null;
          geschuetzt?: boolean;
          grund?: string | null;
          grundflaeche_m2?: number | null;
          heizung?: string | null;
          heizung_jahr?: number | null;
          heizungsersatz?: boolean;
          id?: string;
          kanton?: string | null;
          kontakte?: NonNullable<Json>;
          lage_e?: number | null;
          lage_n?: number | null;
          mandant?: string;
          naechster_schritt?: string | null;
          naechster_schritt_am?: string | null;
          notiz?: string | null;
          nummer?: string | null;
          nutzung?: string | null;
          parzelle?: string | null;
          plz?: string | null;
          punkte?: number;
          punkte_details?: NonNullable<Json>;
          pv_bestand_kw?: number | null;
          pv_geprueft_am?: string | null;
          quell_id?: string | null;
          quell_url?: string;
          quelle?: string;
          recherche?: Json | null;
          recherche_am?: string | null;
          recherche_stand?: string | null;
          rechnung?: NonNullable<Json>;
          schaetzung?: NonNullable<Json>;
          schritt_gemeldet_am?: string | null;
          sprache?: string;
          stand?: string;
          standort_id?: string | null;
          strasse?: string | null;
          stromertrag_kwh?: number | null;
          stufe?: string | null;
          stufe_seit?: string | null;
          titel?: string;
          unterlagen?: NonNullable<Json>;
          verantwortlich_id?: string | null;
          verkaufschance_id?: string | null;
          vertrag_am?: string | null;
          vertrag_kwp?: number | null;
          waermeleistung_kw?: number | null;
          wiedervorlage_am?: string | null;
          wohnungen?: number | null;
          youdera?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "grossprojekte_ausschreibung_id_fkey";
            columns: ["ausschreibung_id"];
            isOneToOne: false;
            referencedRelation: "ausschreibungen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "grossprojekte_entschieden_von_fkey";
            columns: ["entschieden_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "grossprojekte_entschieden_von_fkey";
            columns: ["entschieden_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "grossprojekte_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "grossprojekte_standort_id_fkey";
            columns: ["standort_id"];
            isOneToOne: false;
            referencedRelation: "standorte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "grossprojekte_verantwortlich_id_fkey";
            columns: ["verantwortlich_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "grossprojekte_verantwortlich_id_fkey";
            columns: ["verantwortlich_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "grossprojekte_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: false;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "grossprojekte_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: false;
            referencedRelation: "verkaufschancen";
            referencedColumns: ["id"];
          },
        ];
      };
      handbuch_eintraege: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          art: string;
          bereich: string | null;
          beschreibung_de: string | null;
          beschreibung_fr: string | null;
          datei_de_id: string | null;
          datei_fr_id: string | null;
          datum: string | null;
          dauer_s: number | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          reihenfolge: number | null;
          sprache: string | null;
          titel_de: string;
          titel_fr: string | null;
          version: string | null;
          versionen: NonNullable<Json>;
          vorschaubild_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art: string;
          bereich?: string | null;
          beschreibung_de?: string | null;
          beschreibung_fr?: string | null;
          datei_de_id?: string | null;
          datei_fr_id?: string | null;
          datum?: string | null;
          dauer_s?: number | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          reihenfolge?: number | null;
          sprache?: string | null;
          titel_de: string;
          titel_fr?: string | null;
          version?: string | null;
          versionen?: NonNullable<Json>;
          vorschaubild_id?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          bereich?: string | null;
          beschreibung_de?: string | null;
          beschreibung_fr?: string | null;
          datei_de_id?: string | null;
          datei_fr_id?: string | null;
          datum?: string | null;
          dauer_s?: number | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          reihenfolge?: number | null;
          sprache?: string | null;
          titel_de?: string;
          titel_fr?: string | null;
          version?: string | null;
          versionen?: NonNullable<Json>;
          vorschaubild_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "handbuch_eintraege_datei_de_id_fkey";
            columns: ["datei_de_id"];
            isOneToOne: false;
            referencedRelation: "dokumente";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "handbuch_eintraege_datei_fr_id_fkey";
            columns: ["datei_fr_id"];
            isOneToOne: false;
            referencedRelation: "dokumente";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "handbuch_eintraege_vorschaubild_id_fkey";
            columns: ["vorschaubild_id"];
            isOneToOne: false;
            referencedRelation: "dokumente";
            referencedColumns: ["id"];
          },
        ];
      };
      import_abgleich: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          alt_schluessel: string;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          sammlung: string;
          ziel_id: string;
          ziel_tabelle: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          alt_schluessel: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          sammlung: string;
          ziel_id: string;
          ziel_tabelle: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          alt_schluessel?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          sammlung?: string;
          ziel_id?: string;
          ziel_tabelle?: string;
        };
        Relationships: [];
      };
      import_laeufe: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          beendet_am: string | null;
          bericht: NonNullable<Json>;
          erstellt_am: string;
          erstellt_von: string | null;
          export_vom: string | null;
          export_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          gestartet_am: string;
          id: string;
          ok: boolean | null;
          quelle: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          beendet_am?: string | null;
          bericht?: NonNullable<Json>;
          erstellt_am?: string;
          erstellt_von?: string | null;
          export_vom?: string | null;
          export_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gestartet_am?: string;
          id?: string;
          ok?: boolean | null;
          quelle: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          beendet_am?: string | null;
          bericht?: NonNullable<Json>;
          erstellt_am?: string;
          erstellt_von?: string | null;
          export_vom?: string | null;
          export_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gestartet_am?: string;
          id?: string;
          ok?: boolean | null;
          quelle?: string;
        };
        Relationships: [];
      };
      integrationen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          dienst: string;
          einstellungen: NonNullable<Json>;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          meldung: string | null;
          zuletzt_geprueft_am: string | null;
          zuletzt_ok: boolean | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          dienst: string;
          einstellungen?: NonNullable<Json>;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          meldung?: string | null;
          zuletzt_geprueft_am?: string | null;
          zuletzt_ok?: boolean | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          dienst?: string;
          einstellungen?: NonNullable<Json>;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          meldung?: string | null;
          zuletzt_geprueft_am?: string | null;
          zuletzt_ok?: boolean | null;
        };
        Relationships: [];
      };
      integrations_protokoll: {
        Row: {
          aktion: string;
          dauer_ms: number | null;
          dienst: string;
          id: number;
          meldung: string | null;
          ok: boolean;
          person_id: string | null;
          status: number | null;
          zeitpunkt: string;
        };
        ComputedFields: never;
        Insert: {
          aktion: string;
          dauer_ms?: number | null;
          dienst: string;
          id?: never;
          meldung?: string | null;
          ok: boolean;
          person_id?: string | null;
          status?: number | null;
          zeitpunkt?: string;
        };
        Update: {
          aktion?: string;
          dauer_ms?: number | null;
          dienst?: string;
          id?: never;
          meldung?: string | null;
          ok?: boolean;
          person_id?: string | null;
          status?: number | null;
          zeitpunkt?: string;
        };
        Relationships: [
          {
            foreignKeyName: "integrations_protokoll_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "integrations_protokoll_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      kalender_eintraege: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          anzeige_als: string;
          beginn: string;
          betreff: string | null;
          ende: string;
          erstellt_am: string;
          erstellt_von: string | null;
          extern_id: string | null;
          ganztags: boolean;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          link: string | null;
          mandant: string;
          ort: string | null;
          person_id: string;
          plz: string | null;
          quelle: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          anzeige_als?: string;
          beginn: string;
          betreff?: string | null;
          ende: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          extern_id?: string | null;
          ganztags?: boolean;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          link?: string | null;
          mandant?: string;
          ort?: string | null;
          person_id: string;
          plz?: string | null;
          quelle?: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          anzeige_als?: string;
          beginn?: string;
          betreff?: string | null;
          ende?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          extern_id?: string | null;
          ganztags?: boolean;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          link?: string | null;
          mandant?: string;
          ort?: string | null;
          person_id?: string;
          plz?: string | null;
          quelle?: string;
        };
        Relationships: [
          {
            foreignKeyName: "kalender_eintraege_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "kalender_eintraege_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "kalender_eintraege_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      kalk_bausteine: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          name_de: string;
          name_fr: string;
          reihenfolge: number;
          zeilen: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          name_de: string;
          name_fr: string;
          reihenfolge?: number;
          zeilen?: NonNullable<Json>;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          name_de?: string;
          name_fr?: string;
          reihenfolge?: number;
          zeilen?: NonNullable<Json>;
        };
        Relationships: [];
      };
      kalkulationen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          einkauf_rappen: number | null;
          erstellt_am: string;
          erstellt_von: string | null;
          freigabe: Json | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          leistung_kwp: number | null;
          mandant: string;
          netto_rappen: number | null;
          notiz: string | null;
          offerte_id: string | null;
          positionen: NonNullable<Json>;
          rabatt: number | null;
          titel: string | null;
          total_rappen: number | null;
          variante: string | null;
          varianten: NonNullable<Json>;
          verkauf_rappen: number | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          einkauf_rappen?: number | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          freigabe?: Json | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          leistung_kwp?: number | null;
          mandant?: string;
          netto_rappen?: number | null;
          notiz?: string | null;
          offerte_id?: string | null;
          positionen?: NonNullable<Json>;
          rabatt?: number | null;
          titel?: string | null;
          total_rappen?: number | null;
          variante?: string | null;
          varianten?: NonNullable<Json>;
          verkauf_rappen?: number | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          einkauf_rappen?: number | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          freigabe?: Json | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          leistung_kwp?: number | null;
          mandant?: string;
          netto_rappen?: number | null;
          notiz?: string | null;
          offerte_id?: string | null;
          positionen?: NonNullable<Json>;
          rabatt?: number | null;
          titel?: string | null;
          total_rappen?: number | null;
          variante?: string | null;
          varianten?: NonNullable<Json>;
          verkauf_rappen?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "kalkulationen_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "kalkulationen_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kalkulationen_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["offerte_id"];
          },
          {
            foreignKeyName: "kalkulationen_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["id"];
          },
        ];
      };
      kampagnen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          anzahl: number | null;
          art: string;
          betreff: string | null;
          details: NonNullable<Json>;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          kampagne_id: string | null;
          kontakte: string[];
          mandant: string;
          newsletter_id: string | null;
          versendet_am: string | null;
          versendet_von: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          anzahl?: number | null;
          art: string;
          betreff?: string | null;
          details?: NonNullable<Json>;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kampagne_id?: string | null;
          kontakte?: string[];
          mandant?: string;
          newsletter_id?: string | null;
          versendet_am?: string | null;
          versendet_von?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          anzahl?: number | null;
          art?: string;
          betreff?: string | null;
          details?: NonNullable<Json>;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kampagne_id?: string | null;
          kontakte?: string[];
          mandant?: string;
          newsletter_id?: string | null;
          versendet_am?: string | null;
          versendet_von?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "kampagnen_kampagne_id_fkey";
            columns: ["kampagne_id"];
            isOneToOne: false;
            referencedRelation: "marketing_kampagnen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kampagnen_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "kampagnen_newsletter_id_fkey";
            columns: ["newsletter_id"];
            isOneToOne: false;
            referencedRelation: "newsletter";
            referencedColumns: ["id"];
          },
        ];
      };
      ki_aufrufe: {
        Row: {
          ausgabe_tokens: number;
          bezug_id: string | null;
          bezug_tabelle: string | null;
          cache_tokens: number;
          dauer_ms: number | null;
          eingabe_tokens: number;
          fehler: string | null;
          funktion: string;
          id: number;
          kosten_millirappen: number;
          modell: string;
          ok: boolean;
          person_id: string | null;
          zeitpunkt: string;
        };
        ComputedFields: never;
        Insert: {
          ausgabe_tokens?: number;
          bezug_id?: string | null;
          bezug_tabelle?: string | null;
          cache_tokens?: number;
          dauer_ms?: number | null;
          eingabe_tokens?: number;
          fehler?: string | null;
          funktion: string;
          id?: never;
          kosten_millirappen?: number;
          modell: string;
          ok: boolean;
          person_id?: string | null;
          zeitpunkt?: string;
        };
        Update: {
          ausgabe_tokens?: number;
          bezug_id?: string | null;
          bezug_tabelle?: string | null;
          cache_tokens?: number;
          dauer_ms?: number | null;
          eingabe_tokens?: number;
          fehler?: string | null;
          funktion?: string;
          id?: never;
          kosten_millirappen?: number;
          modell?: string;
          ok?: boolean;
          person_id?: string | null;
          zeitpunkt?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ki_aufrufe_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "ki_aufrufe_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      ki_ergebnisse: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          art: string;
          bezug_id: string;
          bezug_tabelle: string;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          inhalt: NonNullable<Json>;
          modell: string | null;
          person_id: string | null;
          sprache: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art: string;
          bezug_id: string;
          bezug_tabelle: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          inhalt: NonNullable<Json>;
          modell?: string | null;
          person_id?: string | null;
          sprache?: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          bezug_id?: string;
          bezug_tabelle?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          inhalt?: NonNullable<Json>;
          modell?: string | null;
          person_id?: string | null;
          sprache?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ki_ergebnisse_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "ki_ergebnisse_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      ki_gespraeche: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          art: string;
          bezug_id: string | null;
          bezug_tabelle: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          kosten_millirappen: number;
          nachrichten: NonNullable<Json>;
          person_id: string;
          titel: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          bezug_id?: string | null;
          bezug_tabelle?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kosten_millirappen?: number;
          nachrichten?: NonNullable<Json>;
          person_id?: string;
          titel: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          bezug_id?: string | null;
          bezug_tabelle?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kosten_millirappen?: number;
          nachrichten?: NonNullable<Json>;
          person_id?: string;
          titel?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ki_gespraeche_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "ki_gespraeche_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      ki_vorlagen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          art: string;
          auftrag: string;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          kundenart: string | null;
          person_id: string | null;
          reihenfolge: number;
          rollen: string[];
          text_de: string;
          text_fr: string;
          titel_de: string;
          titel_fr: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art: string;
          auftrag: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kundenart?: string | null;
          person_id?: string | null;
          reihenfolge?: number;
          rollen?: string[];
          text_de?: string;
          text_fr?: string;
          titel_de: string;
          titel_fr: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          auftrag?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kundenart?: string | null;
          person_id?: string | null;
          reihenfolge?: number;
          rollen?: string[];
          text_de?: string;
          text_fr?: string;
          titel_de?: string;
          titel_fr?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ki_vorlagen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "ki_vorlagen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      kontakt_rollen: {
        Row: {
          aktiv: boolean;
          alt_daten: Json | null;
          alt_id: string | null;
          angaben: NonNullable<Json>;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          kontakt_id: string;
          rolle: string;
        };
        ComputedFields: never;
        Insert: {
          aktiv?: boolean;
          alt_daten?: Json | null;
          alt_id?: string | null;
          angaben?: NonNullable<Json>;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kontakt_id: string;
          rolle: string;
        };
        Update: {
          aktiv?: boolean;
          alt_daten?: Json | null;
          alt_id?: string | null;
          angaben?: NonNullable<Json>;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kontakt_id?: string;
          rolle?: string;
        };
        Relationships: [
          {
            foreignKeyName: "kontakt_rollen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kontakt_rollen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kontakt_rollen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kontakt_rollen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kontakt_rollen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "kontakt_rollen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
        ];
      };
      kontakt_zugehoerigkeiten: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          bevorzugt: string | null;
          email_direkt: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          firma_id: string;
          funktion: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          hauptkontakt: boolean;
          id: string;
          person_id: string;
          rechnungen: boolean;
          reihenfolge: number;
          telefon_direkt: string | null;
          unterschreibt: boolean;
          vor_ort: boolean;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bevorzugt?: string | null;
          email_direkt?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          firma_id: string;
          funktion?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          hauptkontakt?: boolean;
          id?: string;
          person_id: string;
          rechnungen?: boolean;
          reihenfolge?: number;
          telefon_direkt?: string | null;
          unterschreibt?: boolean;
          vor_ort?: boolean;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bevorzugt?: string | null;
          email_direkt?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          firma_id?: string;
          funktion?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          hauptkontakt?: boolean;
          id?: string;
          person_id?: string;
          rechnungen?: boolean;
          reihenfolge?: number;
          telefon_direkt?: string | null;
          unterschreibt?: boolean;
          vor_ort?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "kontakt_zugehoerigkeiten_firma_id_fkey";
            columns: ["firma_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kontakt_zugehoerigkeiten_firma_id_fkey";
            columns: ["firma_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kontakt_zugehoerigkeiten_firma_id_fkey";
            columns: ["firma_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kontakt_zugehoerigkeiten_firma_id_fkey";
            columns: ["firma_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kontakt_zugehoerigkeiten_firma_id_fkey";
            columns: ["firma_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "kontakt_zugehoerigkeiten_firma_id_fkey";
            columns: ["firma_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "kontakt_zugehoerigkeiten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kontakt_zugehoerigkeiten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kontakt_zugehoerigkeiten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kontakt_zugehoerigkeiten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kontakt_zugehoerigkeiten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "kontakt_zugehoerigkeiten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
        ];
      };
      kontakte: {
        Row: {
          abaninja_abgeglichen_am: string | null;
          abaninja_id: string | null;
          abmelde_schluessel: string;
          alt_daten: Json | null;
          alt_id: string | null;
          anrede: string | null;
          art: string;
          betreuer_id: string | null;
          einwilligung: Json | null;
          email: string | null;
          empfehlungs_code: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          firma: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          herkunft: string | null;
          id: string;
          kontaktart: string;
          kundennummer: number;
          mandant: string;
          nachname: string | null;
          notiz: string | null;
          rechnungs_email: string | null;
          rechnungsadresse: Json | null;
          sprache: string;
          telefon: string | null;
          uid_nr: string | null;
          vorname: string | null;
          werbesperre: boolean;
          zahlungsfrist_tage: number | null;
          zusammengefuehrt_in: string | null;
        };
        ComputedFields: never;
        Insert: {
          abaninja_abgeglichen_am?: string | null;
          abaninja_id?: string | null;
          abmelde_schluessel?: string;
          alt_daten?: Json | null;
          alt_id?: string | null;
          anrede?: string | null;
          art?: string;
          betreuer_id?: string | null;
          einwilligung?: Json | null;
          email?: string | null;
          empfehlungs_code?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          firma?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          herkunft?: string | null;
          id?: string;
          kontaktart?: string;
          kundennummer?: number;
          mandant?: string;
          nachname?: string | null;
          notiz?: string | null;
          rechnungs_email?: string | null;
          rechnungsadresse?: Json | null;
          sprache?: string;
          telefon?: string | null;
          uid_nr?: string | null;
          vorname?: string | null;
          werbesperre?: boolean;
          zahlungsfrist_tage?: number | null;
          zusammengefuehrt_in?: string | null;
        };
        Update: {
          abaninja_abgeglichen_am?: string | null;
          abaninja_id?: string | null;
          abmelde_schluessel?: string;
          alt_daten?: Json | null;
          alt_id?: string | null;
          anrede?: string | null;
          art?: string;
          betreuer_id?: string | null;
          einwilligung?: Json | null;
          email?: string | null;
          empfehlungs_code?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          firma?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          herkunft?: string | null;
          id?: string;
          kontaktart?: string;
          kundennummer?: number;
          mandant?: string;
          nachname?: string | null;
          notiz?: string | null;
          rechnungs_email?: string | null;
          rechnungsadresse?: Json | null;
          sprache?: string;
          telefon?: string | null;
          uid_nr?: string | null;
          vorname?: string | null;
          werbesperre?: boolean;
          zahlungsfrist_tage?: number | null;
          zusammengefuehrt_in?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "kontakte_betreuer_id_fkey";
            columns: ["betreuer_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "kontakte_betreuer_id_fkey";
            columns: ["betreuer_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kontakte_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "kontakte_zusammengefuehrt_in_fkey";
            columns: ["zusammengefuehrt_in"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kontakte_zusammengefuehrt_in_fkey";
            columns: ["zusammengefuehrt_in"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kontakte_zusammengefuehrt_in_fkey";
            columns: ["zusammengefuehrt_in"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kontakte_zusammengefuehrt_in_fkey";
            columns: ["zusammengefuehrt_in"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kontakte_zusammengefuehrt_in_fkey";
            columns: ["zusammengefuehrt_in"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "kontakte_zusammengefuehrt_in_fkey";
            columns: ["zusammengefuehrt_in"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
        ];
      };
      kontaktsperren: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          art: string;
          aufgehoben_am: string | null;
          aufgehoben_von: string | null;
          ausschreibung_id: string | null;
          bis: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          grund: string;
          id: string;
          wert: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art: string;
          aufgehoben_am?: string | null;
          aufgehoben_von?: string | null;
          ausschreibung_id?: string | null;
          bis?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          grund: string;
          id?: string;
          wert: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          aufgehoben_am?: string | null;
          aufgehoben_von?: string | null;
          ausschreibung_id?: string | null;
          bis?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          grund?: string;
          id?: string;
          wert?: string;
        };
        Relationships: [
          {
            foreignKeyName: "kontaktsperren_aufgehoben_von_fkey";
            columns: ["aufgehoben_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "kontaktsperren_aufgehoben_von_fkey";
            columns: ["aufgehoben_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kontaktsperren_ausschreibung_id_fkey";
            columns: ["ausschreibung_id"];
            isOneToOne: false;
            referencedRelation: "ausschreibungen";
            referencedColumns: ["id"];
          },
        ];
      };
      konto_buchungen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          bank_referenz: string;
          betrag_rappen: number;
          datum: string;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          gegenpartei: string | null;
          geloescht_am: string | null;
          id: string;
          konto_id: string;
          kreditor_id: string | null;
          mandant: string;
          referenz: string | null;
          text: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bank_referenz: string;
          betrag_rappen: number;
          datum: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          gegenpartei?: string | null;
          geloescht_am?: string | null;
          id?: string;
          konto_id: string;
          kreditor_id?: string | null;
          mandant?: string;
          referenz?: string | null;
          text?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bank_referenz?: string;
          betrag_rappen?: number;
          datum?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          gegenpartei?: string | null;
          geloescht_am?: string | null;
          id?: string;
          konto_id?: string;
          kreditor_id?: string | null;
          mandant?: string;
          referenz?: string | null;
          text?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "konto_buchungen_konto_id_fkey";
            columns: ["konto_id"];
            isOneToOne: false;
            referencedRelation: "finanz_konten";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "konto_buchungen_kreditor_id_fkey";
            columns: ["kreditor_id"];
            isOneToOne: false;
            referencedRelation: "kreditor_zahlungen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "konto_buchungen_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
        ];
      };
      kreditor_zahlungen: {
        Row: {
          abaninja_uuid: string | null;
          alt_daten: Json | null;
          alt_id: string | null;
          bestellung_id: string | null;
          betrag_rappen: number | null;
          bezahlt_am: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          faellig_am: string | null;
          firma: string;
          firma_id: string | null;
          fixkosten_id: string | null;
          freigabe_am: string | null;
          freigabe_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          geplant_am: string | null;
          geprueft: boolean;
          iban: string | null;
          id: string;
          kampagne_id: string | null;
          kategorie: string | null;
          lieferant_id: string | null;
          mandant: string;
          marketing_kanal: string | null;
          monat: string | null;
          notiz: string | null;
          offen_rappen: number | null;
          prioritaet: string | null;
          projekt_id: string | null;
          pruefung: string | null;
          quelle: string | null;
          rechnung_am: string | null;
          rechnung_nr: string | null;
          referenz: string | null;
          skonto_bis: string | null;
          skonto_prozent: number | null;
          skonto_rappen: number | null;
          status: string;
          text: string | null;
          zahllauf_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          abaninja_uuid?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          bestellung_id?: string | null;
          betrag_rappen?: number | null;
          bezahlt_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          faellig_am?: string | null;
          firma: string;
          firma_id?: string | null;
          fixkosten_id?: string | null;
          freigabe_am?: string | null;
          freigabe_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          geplant_am?: string | null;
          geprueft?: boolean;
          iban?: string | null;
          id?: string;
          kampagne_id?: string | null;
          kategorie?: string | null;
          lieferant_id?: string | null;
          mandant?: string;
          marketing_kanal?: string | null;
          monat?: string | null;
          notiz?: string | null;
          offen_rappen?: number | null;
          prioritaet?: string | null;
          projekt_id?: string | null;
          pruefung?: string | null;
          quelle?: string | null;
          rechnung_am?: string | null;
          rechnung_nr?: string | null;
          referenz?: string | null;
          skonto_bis?: string | null;
          skonto_prozent?: number | null;
          skonto_rappen?: number | null;
          status?: string;
          text?: string | null;
          zahllauf_id?: string | null;
        };
        Update: {
          abaninja_uuid?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          bestellung_id?: string | null;
          betrag_rappen?: number | null;
          bezahlt_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          faellig_am?: string | null;
          firma?: string;
          firma_id?: string | null;
          fixkosten_id?: string | null;
          freigabe_am?: string | null;
          freigabe_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          geplant_am?: string | null;
          geprueft?: boolean;
          iban?: string | null;
          id?: string;
          kampagne_id?: string | null;
          kategorie?: string | null;
          lieferant_id?: string | null;
          mandant?: string;
          marketing_kanal?: string | null;
          monat?: string | null;
          notiz?: string | null;
          offen_rappen?: number | null;
          prioritaet?: string | null;
          projekt_id?: string | null;
          pruefung?: string | null;
          quelle?: string | null;
          rechnung_am?: string | null;
          rechnung_nr?: string | null;
          referenz?: string | null;
          skonto_bis?: string | null;
          skonto_prozent?: number | null;
          skonto_rappen?: number | null;
          status?: string;
          text?: string | null;
          zahllauf_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "kreditor_fixkosten_fk";
            columns: ["fixkosten_id"];
            isOneToOne: false;
            referencedRelation: "fixkosten";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kreditor_zahllauf_fk";
            columns: ["zahllauf_id"];
            isOneToOne: false;
            referencedRelation: "zahllaeufe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kreditor_zahlungen_bestellung_id_fkey";
            columns: ["bestellung_id"];
            isOneToOne: false;
            referencedRelation: "bestellungen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kreditor_zahlungen_bestellung_id_fkey";
            columns: ["bestellung_id"];
            isOneToOne: false;
            referencedRelation: "bestellungen_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kreditor_zahlungen_firma_id_fkey";
            columns: ["firma_id"];
            isOneToOne: false;
            referencedRelation: "firmen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kreditor_zahlungen_freigabe_von_fkey";
            columns: ["freigabe_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "kreditor_zahlungen_freigabe_von_fkey";
            columns: ["freigabe_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kreditor_zahlungen_kampagne_id_fkey";
            columns: ["kampagne_id"];
            isOneToOne: false;
            referencedRelation: "marketing_kampagnen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kreditor_zahlungen_lieferant_id_fkey";
            columns: ["lieferant_id"];
            isOneToOne: false;
            referencedRelation: "lieferanten";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kreditor_zahlungen_lieferant_id_fkey";
            columns: ["lieferant_id"];
            isOneToOne: false;
            referencedRelation: "lieferanten_kennzahlen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kreditor_zahlungen_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "kreditor_zahlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "kreditor_zahlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kreditor_zahlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "kreditor_zahlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "kreditor_zahlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "kreditor_zahlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "kreditor_zahlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kreditor_zahlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
        ];
      };
      kurse: {
        Row: {
          absage_grund: string | null;
          alt_daten: Json | null;
          alt_id: string | null;
          anbieter: string | null;
          art: string | null;
          beantragt_von: string | null;
          besucht_von: string[];
          bewilligt_am: string | null;
          bewilligt_von: string | null;
          bis: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          kosten_rappen: number | null;
          notiz: string | null;
          ort: string | null;
          personen: string[];
          stand: string;
          titel: string;
          vereinbarung_bis: string | null;
          vereinbarung_rappen: number | null;
          von: string | null;
        };
        ComputedFields: never;
        Insert: {
          absage_grund?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          anbieter?: string | null;
          art?: string | null;
          beantragt_von?: string | null;
          besucht_von?: string[];
          bewilligt_am?: string | null;
          bewilligt_von?: string | null;
          bis?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kosten_rappen?: number | null;
          notiz?: string | null;
          ort?: string | null;
          personen?: string[];
          stand?: string;
          titel: string;
          vereinbarung_bis?: string | null;
          vereinbarung_rappen?: number | null;
          von?: string | null;
        };
        Update: {
          absage_grund?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          anbieter?: string | null;
          art?: string | null;
          beantragt_von?: string | null;
          besucht_von?: string[];
          bewilligt_am?: string | null;
          bewilligt_von?: string | null;
          bis?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kosten_rappen?: number | null;
          notiz?: string | null;
          ort?: string | null;
          personen?: string[];
          stand?: string;
          titel?: string;
          vereinbarung_bis?: string | null;
          vereinbarung_rappen?: number | null;
          von?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "kurse_beantragt_von_fkey";
            columns: ["beantragt_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "kurse_beantragt_von_fkey";
            columns: ["beantragt_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kurse_bewilligt_von_fkey";
            columns: ["bewilligt_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "kurse_bewilligt_von_fkey";
            columns: ["bewilligt_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      lager_altbestand: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          bezeichnung: string;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          hersteller: string | null;
          id: string;
          menge: number | null;
          notiz: string | null;
          nummer: string | null;
          typ: string | null;
          verkauf: boolean | null;
          zustand: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bezeichnung: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          hersteller?: string | null;
          id?: string;
          menge?: number | null;
          notiz?: string | null;
          nummer?: string | null;
          typ?: string | null;
          verkauf?: boolean | null;
          zustand?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bezeichnung?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          hersteller?: string | null;
          id?: string;
          menge?: number | null;
          notiz?: string | null;
          nummer?: string | null;
          typ?: string | null;
          verkauf?: boolean | null;
          zustand?: string | null;
        };
        Relationships: [];
      };
      lager_bestellliste: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          artikel_id: string | null;
          bestellt_am: string | null;
          bestellt_von: string | null;
          bezeichnung: string;
          eingetroffen_am: string | null;
          eingetroffen_von: string | null;
          einheit: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          mandant: string;
          menge: number | null;
          notiz: string | null;
          offerte_id: string | null;
          projekt_id: string | null;
          quelle: string;
          schluessel: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          artikel_id?: string | null;
          bestellt_am?: string | null;
          bestellt_von?: string | null;
          bezeichnung: string;
          eingetroffen_am?: string | null;
          eingetroffen_von?: string | null;
          einheit?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          menge?: number | null;
          notiz?: string | null;
          offerte_id?: string | null;
          projekt_id?: string | null;
          quelle: string;
          schluessel: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          artikel_id?: string | null;
          bestellt_am?: string | null;
          bestellt_von?: string | null;
          bezeichnung?: string;
          eingetroffen_am?: string | null;
          eingetroffen_von?: string | null;
          einheit?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          menge?: number | null;
          notiz?: string | null;
          offerte_id?: string | null;
          projekt_id?: string | null;
          quelle?: string;
          schluessel?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lager_bestellliste_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "artikel";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lager_bestellliste_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "artikel_stamm";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lager_bestellliste_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "preisliste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lager_bestellliste_bestellt_von_fkey";
            columns: ["bestellt_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "lager_bestellliste_bestellt_von_fkey";
            columns: ["bestellt_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lager_bestellliste_eingetroffen_von_fkey";
            columns: ["eingetroffen_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "lager_bestellliste_eingetroffen_von_fkey";
            columns: ["eingetroffen_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lager_bestellliste_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "lager_bestellliste_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lager_bestellliste_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["offerte_id"];
          },
          {
            foreignKeyName: "lager_bestellliste_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lager_bestellliste_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "lager_bestellliste_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lager_bestellliste_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "lager_bestellliste_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "lager_bestellliste_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "lager_bestellliste_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "lager_bestellliste_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lager_bestellliste_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
        ];
      };
      lagerbestand: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          artikel_id: string;
          bereich: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          gemeldet_am: string | null;
          gemeldet_text: string | null;
          gemeldet_von: string | null;
          geprueft_am: string | null;
          geprueft_menge: number | null;
          geprueft_von: string | null;
          id: string;
          lagerort_id: string;
          lagerplatz: string | null;
          menge: number;
          mindestmenge: number | null;
          notiz: string | null;
          reserviert: number;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          artikel_id: string;
          bereich?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gemeldet_am?: string | null;
          gemeldet_text?: string | null;
          gemeldet_von?: string | null;
          geprueft_am?: string | null;
          geprueft_menge?: number | null;
          geprueft_von?: string | null;
          id?: string;
          lagerort_id: string;
          lagerplatz?: string | null;
          menge?: number;
          mindestmenge?: number | null;
          notiz?: string | null;
          reserviert?: number;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          artikel_id?: string;
          bereich?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gemeldet_am?: string | null;
          gemeldet_text?: string | null;
          gemeldet_von?: string | null;
          geprueft_am?: string | null;
          geprueft_menge?: number | null;
          geprueft_von?: string | null;
          id?: string;
          lagerort_id?: string;
          lagerplatz?: string | null;
          menge?: number;
          mindestmenge?: number | null;
          notiz?: string | null;
          reserviert?: number;
        };
        Relationships: [
          {
            foreignKeyName: "lagerbestand_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "artikel";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lagerbestand_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "artikel_stamm";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lagerbestand_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "preisliste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lagerbestand_gemeldet_von_fkey";
            columns: ["gemeldet_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "lagerbestand_gemeldet_von_fkey";
            columns: ["gemeldet_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lagerbestand_geprueft_von_fkey";
            columns: ["geprueft_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "lagerbestand_geprueft_von_fkey";
            columns: ["geprueft_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lagerbestand_lagerort_id_fkey";
            columns: ["lagerort_id"];
            isOneToOne: false;
            referencedRelation: "lagerorte";
            referencedColumns: ["id"];
          },
        ];
      };
      lagerbewegungen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          art: string;
          artikel_id: string;
          bestellung_id: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          import_schluessel: string | null;
          lagerort_id: string;
          menge: number;
          notiz: string | null;
          person_id: string | null;
          projekt_id: string | null;
          zeitpunkt: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art: string;
          artikel_id: string;
          bestellung_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          import_schluessel?: string | null;
          lagerort_id: string;
          menge: number;
          notiz?: string | null;
          person_id?: string | null;
          projekt_id?: string | null;
          zeitpunkt?: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          artikel_id?: string;
          bestellung_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          import_schluessel?: string | null;
          lagerort_id?: string;
          menge?: number;
          notiz?: string | null;
          person_id?: string | null;
          projekt_id?: string | null;
          zeitpunkt?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lagerbewegungen_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "artikel";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lagerbewegungen_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "artikel_stamm";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lagerbewegungen_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "preisliste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lagerbewegungen_bestellung_id_fkey";
            columns: ["bestellung_id"];
            isOneToOne: false;
            referencedRelation: "bestellungen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lagerbewegungen_bestellung_id_fkey";
            columns: ["bestellung_id"];
            isOneToOne: false;
            referencedRelation: "bestellungen_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lagerbewegungen_lagerort_id_fkey";
            columns: ["lagerort_id"];
            isOneToOne: false;
            referencedRelation: "lagerorte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lagerbewegungen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "lagerbewegungen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lagerbewegungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "lagerbewegungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lagerbewegungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "lagerbewegungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "lagerbewegungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "lagerbewegungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "lagerbewegungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lagerbewegungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
        ];
      };
      lagerorte: {
        Row: {
          adresse: string | null;
          aktiv: boolean;
          alt_daten: Json | null;
          alt_id: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          mandant: string;
          name: string;
          standort_id: string;
        };
        ComputedFields: never;
        Insert: {
          adresse?: string | null;
          aktiv?: boolean;
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          name: string;
          standort_id: string;
        };
        Update: {
          adresse?: string | null;
          aktiv?: boolean;
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          name?: string;
          standort_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lagerorte_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "lagerorte_standort_id_fkey";
            columns: ["standort_id"];
            isOneToOne: false;
            referencedRelation: "standorte";
            referencedColumns: ["id"];
          },
        ];
      };
      lead_einkauf: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          bericht_text: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          gekauft: number | null;
          geloescht_am: string | null;
          gemeldet: Json | null;
          id: string;
          mandant: string;
          monat: string;
          quelle: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bericht_text?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          gekauft?: number | null;
          geloescht_am?: string | null;
          gemeldet?: Json | null;
          id?: string;
          mandant?: string;
          monat: string;
          quelle: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bericht_text?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          gekauft?: number | null;
          geloescht_am?: string | null;
          gemeldet?: Json | null;
          id?: string;
          mandant?: string;
          monat?: string;
          quelle?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lead_einkauf_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
        ];
      };
      leistungen: {
        Row: {
          aktiv: boolean;
          alt_daten: Json | null;
          alt_id: string | null;
          bereiche: string[];
          einheit: string;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          kosten_rappen: number | null;
          name_de: string;
          name_fr: string;
          reihenfolge: number;
          schluessel: string;
          verkauf_rappen: number;
        };
        ComputedFields: never;
        Insert: {
          aktiv?: boolean;
          alt_daten?: Json | null;
          alt_id?: string | null;
          bereiche?: string[];
          einheit?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kosten_rappen?: number | null;
          name_de: string;
          name_fr: string;
          reihenfolge?: number;
          schluessel: string;
          verkauf_rappen: number;
        };
        Update: {
          aktiv?: boolean;
          alt_daten?: Json | null;
          alt_id?: string | null;
          bereiche?: string[];
          einheit?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kosten_rappen?: number | null;
          name_de?: string;
          name_fr?: string;
          reihenfolge?: number;
          schluessel?: string;
          verkauf_rappen?: number;
        };
        Relationships: [];
      };
      lieferanten: {
        Row: {
          aktiv: boolean;
          alt_daten: Json | null;
          alt_id: string | null;
          bestellschluss: string | null;
          bestellweg: string;
          email_bestellung: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          fracht_frei_ab_rappen: number | null;
          fracht_rappen: number | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          kontakt_id: string | null;
          kundennummer_bei_lieferant: string | null;
          lieferzeit_tage: number | null;
          mindestbestellwert_rappen: number | null;
          name: string;
          notiz: string | null;
          skonto_prozent: number | null;
          skonto_tage: number | null;
          sprache: string;
          telefon: string | null;
          webshop_url: string | null;
          zahlungsziel_tage: number | null;
        };
        ComputedFields: never;
        Insert: {
          aktiv?: boolean;
          alt_daten?: Json | null;
          alt_id?: string | null;
          bestellschluss?: string | null;
          bestellweg?: string;
          email_bestellung?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fracht_frei_ab_rappen?: number | null;
          fracht_rappen?: number | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kontakt_id?: string | null;
          kundennummer_bei_lieferant?: string | null;
          lieferzeit_tage?: number | null;
          mindestbestellwert_rappen?: number | null;
          name: string;
          notiz?: string | null;
          skonto_prozent?: number | null;
          skonto_tage?: number | null;
          sprache?: string;
          telefon?: string | null;
          webshop_url?: string | null;
          zahlungsziel_tage?: number | null;
        };
        Update: {
          aktiv?: boolean;
          alt_daten?: Json | null;
          alt_id?: string | null;
          bestellschluss?: string | null;
          bestellweg?: string;
          email_bestellung?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fracht_frei_ab_rappen?: number | null;
          fracht_rappen?: number | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kontakt_id?: string | null;
          kundennummer_bei_lieferant?: string | null;
          lieferzeit_tage?: number | null;
          mindestbestellwert_rappen?: number | null;
          name?: string;
          notiz?: string | null;
          skonto_prozent?: number | null;
          skonto_tage?: number | null;
          sprache?: string;
          telefon?: string | null;
          webshop_url?: string | null;
          zahlungsziel_tage?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "lieferanten_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lieferanten_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lieferanten_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lieferanten_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lieferanten_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "lieferanten_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
        ];
      };
      lieferantenpreise: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          artikel_id: string;
          artikelnummer: string | null;
          ek_geaendert_am: string | null;
          ek_rappen: number | null;
          ek_vorher_rappen: number | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          lieferant_id: string | null;
          lieferzeit_tage: number | null;
          stand: string | null;
          verpackungseinheit: number | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          artikel_id: string;
          artikelnummer?: string | null;
          ek_geaendert_am?: string | null;
          ek_rappen?: number | null;
          ek_vorher_rappen?: number | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          lieferant_id?: string | null;
          lieferzeit_tage?: number | null;
          stand?: string | null;
          verpackungseinheit?: number | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          artikel_id?: string;
          artikelnummer?: string | null;
          ek_geaendert_am?: string | null;
          ek_rappen?: number | null;
          ek_vorher_rappen?: number | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          lieferant_id?: string | null;
          lieferzeit_tage?: number | null;
          stand?: string | null;
          verpackungseinheit?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "lieferantenpreise_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "artikel";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lieferantenpreise_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "artikel_stamm";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lieferantenpreise_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "preisliste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lieferantenpreise_lieferant_id_fkey";
            columns: ["lieferant_id"];
            isOneToOne: false;
            referencedRelation: "lieferanten";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lieferantenpreise_lieferant_id_fkey";
            columns: ["lieferant_id"];
            isOneToOne: false;
            referencedRelation: "lieferanten_kennzahlen";
            referencedColumns: ["id"];
          },
        ];
      };
      mandanten: {
        Row: {
          email: string | null;
          name: string;
          reihenfolge: number;
          schluessel: string;
          website: string | null;
        };
        ComputedFields: never;
        Insert: {
          email?: string | null;
          name: string;
          reihenfolge?: number;
          schluessel: string;
          website?: string | null;
        };
        Update: {
          email?: string | null;
          name?: string;
          reihenfolge?: number;
          schluessel?: string;
          website?: string | null;
        };
        Relationships: [];
      };
      marketing_ereignisse: {
        Row: {
          am: string;
          art: string;
          ausgang_id: string;
          id: string;
          url: string | null;
        };
        ComputedFields: never;
        Insert: {
          am?: string;
          art: string;
          ausgang_id: string;
          id?: string;
          url?: string | null;
        };
        Update: {
          am?: string;
          art?: string;
          ausgang_id?: string;
          id?: string;
          url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "marketing_ereignisse_ausgang_id_fkey";
            columns: ["ausgang_id"];
            isOneToOne: false;
            referencedRelation: "ausgang_ansicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "marketing_ereignisse_ausgang_id_fkey";
            columns: ["ausgang_id"];
            isOneToOne: false;
            referencedRelation: "ausgangskorb";
            referencedColumns: ["id"];
          },
        ];
      };
      marketing_kampagnen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          art: string;
          budget_rappen: number | null;
          details: NonNullable<Json>;
          ende_am: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          kennzeichen: string | null;
          mandant: string;
          name: string;
          notiz: string | null;
          quelle: string | null;
          sprache: string | null;
          standort_id: string | null;
          start_am: string | null;
          status: string;
          verantwortlich_id: string | null;
          ziel: string | null;
          ziel_leads: number | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          budget_rappen?: number | null;
          details?: NonNullable<Json>;
          ende_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kennzeichen?: string | null;
          mandant?: string;
          name: string;
          notiz?: string | null;
          quelle?: string | null;
          sprache?: string | null;
          standort_id?: string | null;
          start_am?: string | null;
          status?: string;
          verantwortlich_id?: string | null;
          ziel?: string | null;
          ziel_leads?: number | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          budget_rappen?: number | null;
          details?: NonNullable<Json>;
          ende_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kennzeichen?: string | null;
          mandant?: string;
          name?: string;
          notiz?: string | null;
          quelle?: string | null;
          sprache?: string | null;
          standort_id?: string | null;
          start_am?: string | null;
          status?: string;
          verantwortlich_id?: string | null;
          ziel?: string | null;
          ziel_leads?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "marketing_kampagnen_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "marketing_kampagnen_standort_id_fkey";
            columns: ["standort_id"];
            isOneToOne: false;
            referencedRelation: "standorte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "marketing_kampagnen_verantwortlich_id_fkey";
            columns: ["verantwortlich_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "marketing_kampagnen_verantwortlich_id_fkey";
            columns: ["verantwortlich_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      marketing_plaene: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          daten: NonNullable<Json>;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          jahr: number;
          mandant: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          daten?: NonNullable<Json>;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          jahr: number;
          mandant?: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          daten?: NonNullable<Json>;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          jahr?: number;
          mandant?: string;
        };
        Relationships: [
          {
            foreignKeyName: "marketing_plaene_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
        ];
      };
      marketing_plan_aufgaben: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          aufgabe_id: string | null;
          erledigt_am: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          jahr: number;
          mandant: string;
          monat: number;
          notiz: string | null;
          reihenfolge: number;
          text: string;
          wer: string | null;
          wer_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          aufgabe_id?: string | null;
          erledigt_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          jahr: number;
          mandant?: string;
          monat: number;
          notiz?: string | null;
          reihenfolge?: number;
          text: string;
          wer?: string | null;
          wer_id?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          aufgabe_id?: string | null;
          erledigt_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          jahr?: number;
          mandant?: string;
          monat?: number;
          notiz?: string | null;
          reihenfolge?: number;
          text?: string;
          wer?: string | null;
          wer_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "marketing_plan_aufgaben_aufgabe_id_fkey";
            columns: ["aufgabe_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "marketing_plan_aufgaben_aufgabe_id_fkey";
            columns: ["aufgabe_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "marketing_plan_aufgaben_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "marketing_plan_aufgaben_wer_id_fkey";
            columns: ["wer_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "marketing_plan_aufgaben_wer_id_fkey";
            columns: ["wer_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      marketing_plan_kosten: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          jahr: number;
          mandant: string;
          monat: number;
          posten: string;
          rappen: number;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          jahr: number;
          mandant?: string;
          monat: number;
          posten: string;
          rappen?: number;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          jahr?: number;
          mandant?: string;
          monat?: number;
          posten?: string;
          rappen?: number;
        };
        Relationships: [
          {
            foreignKeyName: "marketing_plan_kosten_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
        ];
      };
      marketing_zielgruppen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          beschreibung: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          filter: NonNullable<Json>;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          name: string;
          zuletzt_am: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          beschreibung?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          filter?: NonNullable<Json>;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          name: string;
          zuletzt_am?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          beschreibung?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          filter?: NonNullable<Json>;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          name?: string;
          zuletzt_am?: string | null;
        };
        Relationships: [];
      };
      material_zahlungen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          archiviert: boolean;
          baustelle: string;
          bautermin: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          firma_id: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          geplant_am: string | null;
          id: string;
          mandant: string;
          notiz: string | null;
          positionen: NonNullable<Json>;
          projekt_id: string | null;
          quelle: string | null;
          zahlbar_bis: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          archiviert?: boolean;
          baustelle: string;
          bautermin?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          firma_id?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          geplant_am?: string | null;
          id?: string;
          mandant?: string;
          notiz?: string | null;
          positionen?: NonNullable<Json>;
          projekt_id?: string | null;
          quelle?: string | null;
          zahlbar_bis?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          archiviert?: boolean;
          baustelle?: string;
          bautermin?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          firma_id?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          geplant_am?: string | null;
          id?: string;
          mandant?: string;
          notiz?: string | null;
          positionen?: NonNullable<Json>;
          projekt_id?: string | null;
          quelle?: string | null;
          zahlbar_bis?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "material_zahlungen_firma_id_fkey";
            columns: ["firma_id"];
            isOneToOne: false;
            referencedRelation: "firmen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "material_zahlungen_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "material_zahlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "material_zahlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "material_zahlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "material_zahlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "material_zahlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "material_zahlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "material_zahlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "material_zahlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
        ];
      };
      monatsabschluesse: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          bestaetigt_am: string;
          bestaetigt_von: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          mandant: string;
          monat: string;
          notiz: string | null;
          offen: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bestaetigt_am?: string;
          bestaetigt_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          monat: string;
          notiz?: string | null;
          offen?: NonNullable<Json>;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bestaetigt_am?: string;
          bestaetigt_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          monat?: string;
          notiz?: string | null;
          offen?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "monatsabschluesse_bestaetigt_von_fkey";
            columns: ["bestaetigt_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "monatsabschluesse_bestaetigt_von_fkey";
            columns: ["bestaetigt_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "monatsabschluesse_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
        ];
      };
      mwst_abrechnungen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          betrag_rappen: number;
          bezahlt_am: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          faellig_am: string;
          firma_id: string;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          mandant: string;
          notiz: string | null;
          periode: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          betrag_rappen: number;
          bezahlt_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          faellig_am: string;
          firma_id: string;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          notiz?: string | null;
          periode: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          betrag_rappen?: number;
          bezahlt_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          faellig_am?: string;
          firma_id?: string;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          notiz?: string | null;
          periode?: string;
        };
        Relationships: [
          {
            foreignKeyName: "mwst_abrechnungen_firma_id_fkey";
            columns: ["firma_id"];
            isOneToOne: false;
            referencedRelation: "firmen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "mwst_abrechnungen_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
        ];
      };
      nachtraege: {
        Row: {
          abgelehnt_grund: string | null;
          alt_daten: Json | null;
          alt_id: string | null;
          beschreibung: string;
          bestaetigt_am: string | null;
          betrag_rappen: number | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          mandant: string;
          material: NonNullable<Json>;
          nummer: string;
          person_id: string | null;
          projekt_id: string | null;
          rapport_id: string | null;
          status: string;
          stunden: number | null;
          unterschrift_kunde: Json | null;
        };
        ComputedFields: never;
        Insert: {
          abgelehnt_grund?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          beschreibung: string;
          bestaetigt_am?: string | null;
          betrag_rappen?: number | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          material?: NonNullable<Json>;
          nummer?: string;
          person_id?: string | null;
          projekt_id?: string | null;
          rapport_id?: string | null;
          status?: string;
          stunden?: number | null;
          unterschrift_kunde?: Json | null;
        };
        Update: {
          abgelehnt_grund?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          beschreibung?: string;
          bestaetigt_am?: string | null;
          betrag_rappen?: number | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          material?: NonNullable<Json>;
          nummer?: string;
          person_id?: string | null;
          projekt_id?: string | null;
          rapport_id?: string | null;
          status?: string;
          stunden?: number | null;
          unterschrift_kunde?: Json | null;
        };
        Relationships: [
          {
            foreignKeyName: "nachtraege_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "nachtraege_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "nachtraege_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "nachtraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "nachtraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "nachtraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "nachtraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "nachtraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "nachtraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "nachtraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "nachtraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "nachtraege_rapport_id_fkey";
            columns: ["rapport_id"];
            isOneToOne: false;
            referencedRelation: "offene_service_rapporte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "nachtraege_rapport_id_fkey";
            columns: ["rapport_id"];
            isOneToOne: false;
            referencedRelation: "rapporte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "nachtraege_rapport_id_fkey";
            columns: ["rapport_id"];
            isOneToOne: false;
            referencedRelation: "rapporte_liste";
            referencedColumns: ["id"];
          },
        ];
      };
      netzbetreiber_gemeinden: {
        Row: {
          bfs_nr: number;
          eingelesen_am: string;
          elcom_id: string;
          gemeinde: string;
          jahr: number | null;
          netzbetreiber: string;
        };
        ComputedFields: never;
        Insert: {
          bfs_nr: number;
          eingelesen_am?: string;
          elcom_id: string;
          gemeinde: string;
          jahr?: number | null;
          netzbetreiber: string;
        };
        Update: {
          bfs_nr?: number;
          eingelesen_am?: string;
          elcom_id?: string;
          gemeinde?: string;
          jahr?: number | null;
          netzbetreiber?: string;
        };
        Relationships: [];
      };
      newsletter: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          anzahl: number | null;
          betreff_de: string | null;
          betreff_fr: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          geplant_am: string | null;
          id: string;
          kampagne_id: string | null;
          mandant: string;
          segment: Json | null;
          status: string;
          text_de: string | null;
          text_fr: string | null;
          thema: string;
          versendet_am: string | null;
          versendet_von: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          anzahl?: number | null;
          betreff_de?: string | null;
          betreff_fr?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          geplant_am?: string | null;
          id?: string;
          kampagne_id?: string | null;
          mandant?: string;
          segment?: Json | null;
          status?: string;
          text_de?: string | null;
          text_fr?: string | null;
          thema: string;
          versendet_am?: string | null;
          versendet_von?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          anzahl?: number | null;
          betreff_de?: string | null;
          betreff_fr?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          geplant_am?: string | null;
          id?: string;
          kampagne_id?: string | null;
          mandant?: string;
          segment?: Json | null;
          status?: string;
          text_de?: string | null;
          text_fr?: string | null;
          thema?: string;
          versendet_am?: string | null;
          versendet_von?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "newsletter_kampagne_id_fkey";
            columns: ["kampagne_id"];
            isOneToOne: false;
            referencedRelation: "marketing_kampagnen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "newsletter_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
        ];
      };
      newsletter_empfaenger: {
        Row: {
          abmelde_schluessel: string;
          alt_daten: Json | null;
          alt_id: string | null;
          einwilligung: Json | null;
          email: string;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          gesperrt: boolean;
          id: string;
          kontakt_id: string | null;
          name: string | null;
        };
        ComputedFields: never;
        Insert: {
          abmelde_schluessel?: string;
          alt_daten?: Json | null;
          alt_id?: string | null;
          einwilligung?: Json | null;
          email: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gesperrt?: boolean;
          id?: string;
          kontakt_id?: string | null;
          name?: string | null;
        };
        Update: {
          abmelde_schluessel?: string;
          alt_daten?: Json | null;
          alt_id?: string | null;
          einwilligung?: Json | null;
          email?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gesperrt?: boolean;
          id?: string;
          kontakt_id?: string | null;
          name?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "newsletter_empfaenger_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "newsletter_empfaenger_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "newsletter_empfaenger_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "newsletter_empfaenger_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "newsletter_empfaenger_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "newsletter_empfaenger_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
        ];
      };
      objekte: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          breite: number | null;
          dach: NonNullable<Json>;
          dachform: string | null;
          eigentum: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          gebaeudeart: string | null;
          geloescht_am: string | null;
          gemeinde: string | null;
          heizung: string | null;
          heizung_geprueft_am: string | null;
          id: string;
          kanton: string | null;
          kontakt_id: string;
          laenge: number | null;
          mandant: string;
          netzbetreiber: string | null;
          ort: string | null;
          plz: string | null;
          region_id: string | null;
          strasse: string | null;
          verbrauch_kwh: number | null;
          vor_ort: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          breite?: number | null;
          dach?: NonNullable<Json>;
          dachform?: string | null;
          eigentum?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          gebaeudeart?: string | null;
          geloescht_am?: string | null;
          gemeinde?: string | null;
          heizung?: string | null;
          heizung_geprueft_am?: string | null;
          id?: string;
          kanton?: string | null;
          kontakt_id: string;
          laenge?: number | null;
          mandant?: string;
          netzbetreiber?: string | null;
          ort?: string | null;
          plz?: string | null;
          region_id?: string | null;
          strasse?: string | null;
          verbrauch_kwh?: number | null;
          vor_ort?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          breite?: number | null;
          dach?: NonNullable<Json>;
          dachform?: string | null;
          eigentum?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          gebaeudeart?: string | null;
          geloescht_am?: string | null;
          gemeinde?: string | null;
          heizung?: string | null;
          heizung_geprueft_am?: string | null;
          id?: string;
          kanton?: string | null;
          kontakt_id?: string;
          laenge?: number | null;
          mandant?: string;
          netzbetreiber?: string | null;
          ort?: string | null;
          plz?: string | null;
          region_id?: string | null;
          strasse?: string | null;
          verbrauch_kwh?: number | null;
          vor_ort?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "objekte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "objekte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "objekte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "objekte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "objekte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "objekte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "objekte_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "objekte_region_id_fkey";
            columns: ["region_id"];
            isOneToOne: false;
            referencedRelation: "regionen";
            referencedColumns: ["id"];
          },
        ];
      };
      offerten: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          angebot_am: string | null;
          angebot_am_frueher: string[] | null;
          anzahl_module: number | null;
          art: string;
          batterie: string | null;
          betrag_manuell: boolean;
          betrag_rappen: number | null;
          chance_prozent: number | null;
          entscheid: string | null;
          entscheid_am: string | null;
          entscheid_erwartet: string | null;
          entscheid_von: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          eturnity_id: string | null;
          freigabe: Json | null;
          geaendert_am: string;
          geloescht_am: string | null;
          gueltig_bis: string | null;
          id: string;
          jahr: number | null;
          konkurrenz: string | null;
          kontakt_id: string;
          leistung_kwp: number | null;
          mandant: string;
          nachfass_ergebnis: string | null;
          nachfass_schritt: number;
          nachfassen: string | null;
          nachfassen_am: string | null;
          nummer: string;
          objekt_id: string | null;
          portal_wahl: NonNullable<Json>;
          rabatt_prozent: number | null;
          sprache: string;
          standort_id: string | null;
          status: string;
          stueckliste: Json | null;
          titel: string | null;
          unterlagen: NonNullable<Json>;
          variante: string | null;
          varianten: NonNullable<Json>;
          verantwortlich_id: string | null;
          verkaufschance_id: string | null;
          verlustgrund: string | null;
          versionen: NonNullable<Json>;
          vertagt_grund: string | null;
          wechselrichter: string | null;
          wirtschaftlichkeit: Json | null;
          zurueckgegeben: Json | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          angebot_am?: string | null;
          angebot_am_frueher?: string[] | null;
          anzahl_module?: number | null;
          art?: string;
          batterie?: string | null;
          betrag_manuell?: boolean;
          betrag_rappen?: number | null;
          chance_prozent?: number | null;
          entscheid?: string | null;
          entscheid_am?: string | null;
          entscheid_erwartet?: string | null;
          entscheid_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          eturnity_id?: string | null;
          freigabe?: Json | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gueltig_bis?: string | null;
          id?: string;
          jahr?: number | null;
          konkurrenz?: string | null;
          kontakt_id: string;
          leistung_kwp?: number | null;
          mandant?: string;
          nachfass_ergebnis?: string | null;
          nachfass_schritt?: number;
          nachfassen?: string | null;
          nachfassen_am?: string | null;
          nummer: string;
          objekt_id?: string | null;
          portal_wahl?: NonNullable<Json>;
          rabatt_prozent?: number | null;
          sprache?: string;
          standort_id?: string | null;
          status?: string;
          stueckliste?: Json | null;
          titel?: string | null;
          unterlagen?: NonNullable<Json>;
          variante?: string | null;
          varianten?: NonNullable<Json>;
          verantwortlich_id?: string | null;
          verkaufschance_id?: string | null;
          verlustgrund?: string | null;
          versionen?: NonNullable<Json>;
          vertagt_grund?: string | null;
          wechselrichter?: string | null;
          wirtschaftlichkeit?: Json | null;
          zurueckgegeben?: Json | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          angebot_am?: string | null;
          angebot_am_frueher?: string[] | null;
          anzahl_module?: number | null;
          art?: string;
          batterie?: string | null;
          betrag_manuell?: boolean;
          betrag_rappen?: number | null;
          chance_prozent?: number | null;
          entscheid?: string | null;
          entscheid_am?: string | null;
          entscheid_erwartet?: string | null;
          entscheid_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          eturnity_id?: string | null;
          freigabe?: Json | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gueltig_bis?: string | null;
          id?: string;
          jahr?: number | null;
          konkurrenz?: string | null;
          kontakt_id?: string;
          leistung_kwp?: number | null;
          mandant?: string;
          nachfass_ergebnis?: string | null;
          nachfass_schritt?: number;
          nachfassen?: string | null;
          nachfassen_am?: string | null;
          nummer?: string;
          objekt_id?: string | null;
          portal_wahl?: NonNullable<Json>;
          rabatt_prozent?: number | null;
          sprache?: string;
          standort_id?: string | null;
          status?: string;
          stueckliste?: Json | null;
          titel?: string | null;
          unterlagen?: NonNullable<Json>;
          variante?: string | null;
          varianten?: NonNullable<Json>;
          verantwortlich_id?: string | null;
          verkaufschance_id?: string | null;
          verlustgrund?: string | null;
          versionen?: NonNullable<Json>;
          vertagt_grund?: string | null;
          wechselrichter?: string | null;
          wirtschaftlichkeit?: Json | null;
          zurueckgegeben?: Json | null;
        };
        Relationships: [
          {
            foreignKeyName: "offerten_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "offerten_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "offerten_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "offerten_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "offerten_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "offerten_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "offerten_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "offerten_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["objekt_id"];
          },
          {
            foreignKeyName: "offerten_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "objekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "offerten_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["objekt_id"];
          },
          {
            foreignKeyName: "offerten_standort_id_fkey";
            columns: ["standort_id"];
            isOneToOne: false;
            referencedRelation: "standorte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "offerten_verantwortlich_id_fkey";
            columns: ["verantwortlich_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "offerten_verantwortlich_id_fkey";
            columns: ["verantwortlich_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "offerten_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: false;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "offerten_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: false;
            referencedRelation: "verkaufschancen";
            referencedColumns: ["id"];
          },
        ];
      };
      partner_angaben: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          bewertung_notiz: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          kontakt_id: string;
          land: string;
          ort: string | null;
          plz: string | null;
          rechtsform: string | null;
          strasse: string | null;
          webseite: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bewertung_notiz?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kontakt_id: string;
          land?: string;
          ort?: string | null;
          plz?: string | null;
          rechtsform?: string | null;
          strasse?: string | null;
          webseite?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bewertung_notiz?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kontakt_id?: string;
          land?: string;
          ort?: string | null;
          plz?: string | null;
          rechtsform?: string | null;
          strasse?: string | null;
          webseite?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "partner_angaben_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: true;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "partner_angaben_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: true;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "partner_angaben_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: true;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "partner_angaben_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: true;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "partner_angaben_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: true;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "partner_angaben_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: true;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
        ];
      };
      partner_nachweise: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          art: string;
          dokument_id: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          gueltig_bis: string | null;
          id: string;
          kontakt_id: string;
          notiz: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art: string;
          dokument_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gueltig_bis?: string | null;
          id?: string;
          kontakt_id: string;
          notiz?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          dokument_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gueltig_bis?: string | null;
          id?: string;
          kontakt_id?: string;
          notiz?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "partner_nachweise_dokument_id_fkey";
            columns: ["dokument_id"];
            isOneToOne: false;
            referencedRelation: "dokumente";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "partner_nachweise_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "partner_nachweise_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "partner_nachweise_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "partner_nachweise_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "partner_nachweise_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "partner_nachweise_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
        ];
      };
      personal_akten: {
        Row: {
          ahv_nr: string | null;
          alt_daten: Json | null;
          alt_id: string | null;
          austritt: string | null;
          austrittsgrund: string | null;
          befristet_bis: string | null;
          bewilligung: string | null;
          bewilligung_bis: string | null;
          eintritt: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          ferientage: number | null;
          funktion: string | null;
          geaendert_am: string;
          geburtsdatum: string | null;
          geloescht_am: string | null;
          hosengroesse: string | null;
          iban: string | null;
          id: string;
          kleidergroesse: string | null;
          kuendigungsfrist_monate: number | null;
          mail_privat: string | null;
          naechstes_gespraech: string | null;
          nationalitaet: string | null;
          notfall_beziehung: string | null;
          notfall_name: string | null;
          notfall_telefon: string | null;
          notiz: string | null;
          ort: string | null;
          pensum: number | null;
          person_id: string;
          plz: string | null;
          probezeit_bis: string | null;
          schuhgroesse: string | null;
          strasse: string | null;
          telefon_privat: string | null;
          vertrag_unterschrieben_am: string | null;
          vertragsart: string | null;
          vorgesetzt_id: string | null;
          wochenstunden: number | null;
          zeit_ab: string | null;
          zivilstand: string | null;
        };
        ComputedFields: never;
        Insert: {
          ahv_nr?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          austritt?: string | null;
          austrittsgrund?: string | null;
          befristet_bis?: string | null;
          bewilligung?: string | null;
          bewilligung_bis?: string | null;
          eintritt?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          ferientage?: number | null;
          funktion?: string | null;
          geaendert_am?: string;
          geburtsdatum?: string | null;
          geloescht_am?: string | null;
          hosengroesse?: string | null;
          iban?: string | null;
          id?: string;
          kleidergroesse?: string | null;
          kuendigungsfrist_monate?: number | null;
          mail_privat?: string | null;
          naechstes_gespraech?: string | null;
          nationalitaet?: string | null;
          notfall_beziehung?: string | null;
          notfall_name?: string | null;
          notfall_telefon?: string | null;
          notiz?: string | null;
          ort?: string | null;
          pensum?: number | null;
          person_id: string;
          plz?: string | null;
          probezeit_bis?: string | null;
          schuhgroesse?: string | null;
          strasse?: string | null;
          telefon_privat?: string | null;
          vertrag_unterschrieben_am?: string | null;
          vertragsart?: string | null;
          vorgesetzt_id?: string | null;
          wochenstunden?: number | null;
          zeit_ab?: string | null;
          zivilstand?: string | null;
        };
        Update: {
          ahv_nr?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          austritt?: string | null;
          austrittsgrund?: string | null;
          befristet_bis?: string | null;
          bewilligung?: string | null;
          bewilligung_bis?: string | null;
          eintritt?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          ferientage?: number | null;
          funktion?: string | null;
          geaendert_am?: string;
          geburtsdatum?: string | null;
          geloescht_am?: string | null;
          hosengroesse?: string | null;
          iban?: string | null;
          id?: string;
          kleidergroesse?: string | null;
          kuendigungsfrist_monate?: number | null;
          mail_privat?: string | null;
          naechstes_gespraech?: string | null;
          nationalitaet?: string | null;
          notfall_beziehung?: string | null;
          notfall_name?: string | null;
          notfall_telefon?: string | null;
          notiz?: string | null;
          ort?: string | null;
          pensum?: number | null;
          person_id?: string;
          plz?: string | null;
          probezeit_bis?: string | null;
          schuhgroesse?: string | null;
          strasse?: string | null;
          telefon_privat?: string | null;
          vertrag_unterschrieben_am?: string | null;
          vertragsart?: string | null;
          vorgesetzt_id?: string | null;
          wochenstunden?: number | null;
          zeit_ab?: string | null;
          zivilstand?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "personal_akten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "personal_akten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "personal_akten_vorgesetzt_id_fkey";
            columns: ["vorgesetzt_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "personal_akten_vorgesetzt_id_fkey";
            columns: ["vorgesetzt_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      personal_dokumente: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          art: string;
          datei_pfad: string;
          datum: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          person_id: string;
          titel: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art: string;
          datei_pfad: string;
          datum?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          person_id: string;
          titel: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          datei_pfad?: string;
          datum?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          person_id?: string;
          titel?: string;
        };
        Relationships: [
          {
            foreignKeyName: "personal_dokumente_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "personal_dokumente_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      personal_gespraeche: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          art: string;
          datum: string;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          gefuehrt_von: string | null;
          geloescht_am: string | null;
          id: string;
          notiz: string | null;
          person_id: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art: string;
          datum: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          gefuehrt_von?: string | null;
          geloescht_am?: string | null;
          id?: string;
          notiz?: string | null;
          person_id: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          datum?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          gefuehrt_von?: string | null;
          geloescht_am?: string | null;
          id?: string;
          notiz?: string | null;
          person_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "personal_gespraeche_gefuehrt_von_fkey";
            columns: ["gefuehrt_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "personal_gespraeche_gefuehrt_von_fkey";
            columns: ["gefuehrt_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "personal_gespraeche_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "personal_gespraeche_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      personal_loehne: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          anzahl_loehne: number | null;
          betrag_rappen: number;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          gueltig_ab: string;
          id: string;
          lohnart: string;
          notiz: string | null;
          person_id: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          anzahl_loehne?: number | null;
          betrag_rappen: number;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gueltig_ab: string;
          id?: string;
          lohnart: string;
          notiz?: string | null;
          person_id: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          anzahl_loehne?: number | null;
          betrag_rappen?: number;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gueltig_ab?: string;
          id?: string;
          lohnart?: string;
          notiz?: string | null;
          person_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "personal_loehne_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "personal_loehne_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      personen: {
        Row: {
          aktiv: boolean;
          alt_daten: Json | null;
          alt_id: string | null;
          aussendienst: boolean;
          austritt_am: string | null;
          auth_user_id: string | null;
          bereiche: string[];
          darstellung: string | null;
          email: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          kuerzel: string;
          kurzzeichen: string | null;
          mandant_aktiv: string;
          mandate: string[];
          nachfolge_id: string | null;
          name: string;
          profil: NonNullable<Json>;
          rechte: string[];
          rolle: string;
          sprache: string;
          standort_id: string | null;
          zuletzt_aktiv: string | null;
        };
        ComputedFields: never;
        Insert: {
          aktiv?: boolean;
          alt_daten?: Json | null;
          alt_id?: string | null;
          aussendienst?: boolean;
          austritt_am?: string | null;
          auth_user_id?: string | null;
          bereiche?: string[];
          darstellung?: string | null;
          email?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kuerzel: string;
          kurzzeichen?: string | null;
          mandant_aktiv?: string;
          mandate?: string[];
          nachfolge_id?: string | null;
          name: string;
          profil?: NonNullable<Json>;
          rechte?: string[];
          rolle?: string;
          sprache?: string;
          standort_id?: string | null;
          zuletzt_aktiv?: string | null;
        };
        Update: {
          aktiv?: boolean;
          alt_daten?: Json | null;
          alt_id?: string | null;
          aussendienst?: boolean;
          austritt_am?: string | null;
          auth_user_id?: string | null;
          bereiche?: string[];
          darstellung?: string | null;
          email?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kuerzel?: string;
          kurzzeichen?: string | null;
          mandant_aktiv?: string;
          mandate?: string[];
          nachfolge_id?: string | null;
          name?: string;
          profil?: NonNullable<Json>;
          rechte?: string[];
          rolle?: string;
          sprache?: string;
          standort_id?: string | null;
          zuletzt_aktiv?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "personen_mandant_aktiv_fkey";
            columns: ["mandant_aktiv"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "personen_nachfolge_id_fkey";
            columns: ["nachfolge_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "personen_nachfolge_id_fkey";
            columns: ["nachfolge_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "personen_rolle_fk";
            columns: ["rolle"];
            isOneToOne: false;
            referencedRelation: "rollen";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "personen_standort_fk";
            columns: ["standort_id"];
            isOneToOne: false;
            referencedRelation: "standorte";
            referencedColumns: ["id"];
          },
        ];
      };
      plz_gemeinden: {
        Row: {
          bfs_nr: number | null;
          eingelesen_am: string;
          gemeinde: string | null;
          plz: string;
        };
        ComputedFields: never;
        Insert: {
          bfs_nr?: number | null;
          eingelesen_am?: string;
          gemeinde?: string | null;
          plz: string;
        };
        Update: {
          bfs_nr?: number | null;
          eingelesen_am?: string;
          gemeinde?: string | null;
          plz?: string;
        };
        Relationships: [
          {
            foreignKeyName: "plz_gemeinden_plz_fkey";
            columns: ["plz"];
            isOneToOne: true;
            referencedRelation: "plz_verzeichnis";
            referencedColumns: ["plz"];
          },
        ];
      };
      plz_ortschaften: {
        Row: {
          ort: string;
          ort_name: string | null;
          plz: string;
        };
        ComputedFields: never;
        Insert: {
          ort: string;
          ort_name?: never;
          plz: string;
        };
        Update: {
          ort?: string;
          ort_name?: never;
          plz?: string;
        };
        Relationships: [
          {
            foreignKeyName: "plz_ortschaften_plz_fkey";
            columns: ["plz"];
            isOneToOne: false;
            referencedRelation: "plz_verzeichnis";
            referencedColumns: ["plz"];
          },
        ];
      };
      plz_verzeichnis: {
        Row: {
          breite: number;
          hoehe: number | null;
          kanton: string;
          laenge: number;
          ort: string;
          ort_name: string | null;
          plz: string;
        };
        ComputedFields: never;
        Insert: {
          breite: number;
          hoehe?: number | null;
          kanton: string;
          laenge: number;
          ort: string;
          ort_name?: never;
          plz: string;
        };
        Update: {
          breite?: number;
          hoehe?: number | null;
          kanton?: string;
          laenge?: number;
          ort?: string;
          ort_name?: never;
          plz?: string;
        };
        Relationships: [];
      };
      portal_anliegen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          antwort: string | null;
          art: string;
          aufgabe_id: string | null;
          beantwortet_am: string | null;
          beantwortet_von: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          fassung_id: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          kontakt_id: string;
          mandant: string;
          objekt_id: string | null;
          rueckmeldung_bis: string | null;
          service_fall_id: string | null;
          text: string;
          wunsch: Json | null;
          zugang_id: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          antwort?: string | null;
          art: string;
          aufgabe_id?: string | null;
          beantwortet_am?: string | null;
          beantwortet_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fassung_id?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id: string;
          kontakt_id: string;
          mandant?: string;
          objekt_id?: string | null;
          rueckmeldung_bis?: string | null;
          service_fall_id?: string | null;
          text: string;
          wunsch?: Json | null;
          zugang_id: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          antwort?: string | null;
          art?: string;
          aufgabe_id?: string | null;
          beantwortet_am?: string | null;
          beantwortet_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fassung_id?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kontakt_id?: string;
          mandant?: string;
          objekt_id?: string | null;
          rueckmeldung_bis?: string | null;
          service_fall_id?: string | null;
          text?: string;
          wunsch?: Json | null;
          zugang_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "portal_anliegen_aufgabe_id_fkey";
            columns: ["aufgabe_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_anliegen_aufgabe_id_fkey";
            columns: ["aufgabe_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_anliegen_beantwortet_von_fkey";
            columns: ["beantwortet_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "portal_anliegen_beantwortet_von_fkey";
            columns: ["beantwortet_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_anliegen_fassung_id_fkey";
            columns: ["fassung_id"];
            isOneToOne: false;
            referencedRelation: "dokument_fassungen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_anliegen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_anliegen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_anliegen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_anliegen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_anliegen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "portal_anliegen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "portal_anliegen_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "portal_anliegen_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["objekt_id"];
          },
          {
            foreignKeyName: "portal_anliegen_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "objekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_anliegen_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["objekt_id"];
          },
          {
            foreignKeyName: "portal_anliegen_service_fall_id_fkey";
            columns: ["service_fall_id"];
            isOneToOne: false;
            referencedRelation: "service_faelle";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_anliegen_service_fall_id_fkey";
            columns: ["service_fall_id"];
            isOneToOne: false;
            referencedRelation: "service_termine";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_anliegen_zugang_id_fkey";
            columns: ["zugang_id"];
            isOneToOne: false;
            referencedRelation: "portal_zugaenge";
            referencedColumns: ["id"];
          },
        ];
      };
      portal_ereignisse: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          am: string;
          art: string;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          gewerk: string | null;
          id: string;
          kontakt_id: string;
          mandant: string;
          objekt_id: string | null;
          projekt_id: string | null;
          schluessel: string;
          verkaufschance_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          am?: string;
          art: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gewerk?: string | null;
          id?: string;
          kontakt_id: string;
          mandant?: string;
          objekt_id?: string | null;
          projekt_id?: string | null;
          schluessel: string;
          verkaufschance_id?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          am?: string;
          art?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gewerk?: string | null;
          id?: string;
          kontakt_id?: string;
          mandant?: string;
          objekt_id?: string | null;
          projekt_id?: string | null;
          schluessel?: string;
          verkaufschance_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "portal_ereignisse_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_ereignisse_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_ereignisse_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_ereignisse_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_ereignisse_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "portal_ereignisse_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "portal_ereignisse_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "portal_ereignisse_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["objekt_id"];
          },
          {
            foreignKeyName: "portal_ereignisse_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "objekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_ereignisse_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["objekt_id"];
          },
          {
            foreignKeyName: "portal_ereignisse_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "portal_ereignisse_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_ereignisse_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "portal_ereignisse_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "portal_ereignisse_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "portal_ereignisse_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "portal_ereignisse_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_ereignisse_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "portal_ereignisse_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: false;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_ereignisse_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: false;
            referencedRelation: "verkaufschancen";
            referencedColumns: ["id"];
          },
        ];
      };
      portal_rollen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          grossprojekt_id: string | null;
          gueltig_bis: string | null;
          id: string;
          mandant: string;
          objekt_id: string | null;
          rolle: string;
          zugang_id: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          grossprojekt_id?: string | null;
          gueltig_bis?: string | null;
          id?: string;
          mandant?: string;
          objekt_id?: string | null;
          rolle: string;
          zugang_id: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          grossprojekt_id?: string | null;
          gueltig_bis?: string | null;
          id?: string;
          mandant?: string;
          objekt_id?: string | null;
          rolle?: string;
          zugang_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "portal_rollen_grossprojekt_id_fkey";
            columns: ["grossprojekt_id"];
            isOneToOne: false;
            referencedRelation: "grossprojekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_rollen_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "portal_rollen_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["objekt_id"];
          },
          {
            foreignKeyName: "portal_rollen_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "objekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_rollen_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["objekt_id"];
          },
          {
            foreignKeyName: "portal_rollen_zugang_id_fkey";
            columns: ["zugang_id"];
            isOneToOne: false;
            referencedRelation: "portal_zugaenge";
            referencedColumns: ["id"];
          },
        ];
      };
      portal_termine: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          bestaetigt_am: string | null;
          bestaetigt_von: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          kontakt_id: string;
          mandant: string;
          termin_am: string;
          verkaufschance_id: string;
          verschieben_anliegen_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bestaetigt_am?: string | null;
          bestaetigt_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kontakt_id: string;
          mandant?: string;
          termin_am: string;
          verkaufschance_id: string;
          verschieben_anliegen_id?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bestaetigt_am?: string | null;
          bestaetigt_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kontakt_id?: string;
          mandant?: string;
          termin_am?: string;
          verkaufschance_id?: string;
          verschieben_anliegen_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "portal_termine_bestaetigt_von_fkey";
            columns: ["bestaetigt_von"];
            isOneToOne: false;
            referencedRelation: "portal_zugaenge";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_termine_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_termine_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_termine_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_termine_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_termine_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "portal_termine_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "portal_termine_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "portal_termine_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: false;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_termine_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: false;
            referencedRelation: "verkaufschancen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_termine_verschieben_anliegen_id_fkey";
            columns: ["verschieben_anliegen_id"];
            isOneToOne: false;
            referencedRelation: "portal_anliegen";
            referencedColumns: ["id"];
          },
        ];
      };
      portal_unterschriften: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          erfasst_von: string | null;
          erklaerungen: Json | null;
          erstellt_am: string;
          erstellt_von: string | null;
          fassung_id: string;
          funktion: string;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          kanal: string | null;
          kontakt_id: string;
          mandant: string;
          name: string;
          sha256: string | null;
          status: string;
          unterzeichnet_am: string | null;
          weg: string | null;
          zeichnung: Json | null;
          zugang_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erfasst_von?: string | null;
          erklaerungen?: Json | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fassung_id: string;
          funktion?: string;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kanal?: string | null;
          kontakt_id: string;
          mandant?: string;
          name: string;
          sha256?: string | null;
          status?: string;
          unterzeichnet_am?: string | null;
          weg?: string | null;
          zeichnung?: Json | null;
          zugang_id?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erfasst_von?: string | null;
          erklaerungen?: Json | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fassung_id?: string;
          funktion?: string;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kanal?: string | null;
          kontakt_id?: string;
          mandant?: string;
          name?: string;
          sha256?: string | null;
          status?: string;
          unterzeichnet_am?: string | null;
          weg?: string | null;
          zeichnung?: Json | null;
          zugang_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "portal_unterschriften_erfasst_von_fkey";
            columns: ["erfasst_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "portal_unterschriften_erfasst_von_fkey";
            columns: ["erfasst_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_unterschriften_fassung_id_fkey";
            columns: ["fassung_id"];
            isOneToOne: false;
            referencedRelation: "dokument_fassungen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_unterschriften_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_unterschriften_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_unterschriften_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_unterschriften_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_unterschriften_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "portal_unterschriften_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "portal_unterschriften_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "portal_unterschriften_zugang_id_fkey";
            columns: ["zugang_id"];
            isOneToOne: false;
            referencedRelation: "portal_zugaenge";
            referencedColumns: ["id"];
          },
        ];
      };
      portal_uploads: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          art: string;
          bytes: number;
          dokument_id: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          fertig_am: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          kontakt_id: string;
          mandant: string;
          name: string;
          objekt_id: string | null;
          pfad: string;
          stand: string;
          typ: string;
          zugang_id: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art: string;
          bytes: number;
          dokument_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fertig_am?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id: string;
          kontakt_id: string;
          mandant?: string;
          name: string;
          objekt_id?: string | null;
          pfad: string;
          stand?: string;
          typ: string;
          zugang_id: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          bytes?: number;
          dokument_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fertig_am?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kontakt_id?: string;
          mandant?: string;
          name?: string;
          objekt_id?: string | null;
          pfad?: string;
          stand?: string;
          typ?: string;
          zugang_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "portal_uploads_dokument_id_fkey";
            columns: ["dokument_id"];
            isOneToOne: false;
            referencedRelation: "dokumente";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_uploads_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_uploads_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_uploads_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_uploads_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_uploads_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "portal_uploads_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "portal_uploads_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "portal_uploads_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["objekt_id"];
          },
          {
            foreignKeyName: "portal_uploads_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "objekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_uploads_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["objekt_id"];
          },
          {
            foreignKeyName: "portal_uploads_zugang_id_fkey";
            columns: ["zugang_id"];
            isOneToOne: false;
            referencedRelation: "portal_zugaenge";
            referencedColumns: ["id"];
          },
        ];
      };
      portal_zugaenge: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          eingeladen_am: string | null;
          eingeladen_von: string | null;
          einladung_ausgang_id: string | null;
          email: string;
          erste_anmeldung_am: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          gesperrt_am: string | null;
          gesperrt_grund: string | null;
          gesperrt_von: string | null;
          id: string;
          kontakt_id: string;
          letzte_anmeldung_am: string | null;
          mandant: string;
          sprache: string;
          status: string;
          telefon: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          eingeladen_am?: string | null;
          eingeladen_von?: string | null;
          einladung_ausgang_id?: string | null;
          email: string;
          erste_anmeldung_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gesperrt_am?: string | null;
          gesperrt_grund?: string | null;
          gesperrt_von?: string | null;
          id?: string;
          kontakt_id: string;
          letzte_anmeldung_am?: string | null;
          mandant?: string;
          sprache?: string;
          status?: string;
          telefon?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          eingeladen_am?: string | null;
          eingeladen_von?: string | null;
          einladung_ausgang_id?: string | null;
          email?: string;
          erste_anmeldung_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gesperrt_am?: string | null;
          gesperrt_grund?: string | null;
          gesperrt_von?: string | null;
          id?: string;
          kontakt_id?: string;
          letzte_anmeldung_am?: string | null;
          mandant?: string;
          sprache?: string;
          status?: string;
          telefon?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "portal_zugaenge_eingeladen_von_fkey";
            columns: ["eingeladen_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "portal_zugaenge_eingeladen_von_fkey";
            columns: ["eingeladen_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_zugaenge_einladung_ausgang_id_fkey";
            columns: ["einladung_ausgang_id"];
            isOneToOne: false;
            referencedRelation: "ausgang_ansicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_zugaenge_einladung_ausgang_id_fkey";
            columns: ["einladung_ausgang_id"];
            isOneToOne: false;
            referencedRelation: "ausgangskorb";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_zugaenge_gesperrt_von_fkey";
            columns: ["gesperrt_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "portal_zugaenge_gesperrt_von_fkey";
            columns: ["gesperrt_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_zugaenge_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_zugaenge_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_zugaenge_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_zugaenge_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "portal_zugaenge_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "portal_zugaenge_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "portal_zugaenge_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
        ];
      };
      posteingang: {
        Row: {
          abgeholt_von: string;
          alt_daten: Json | null;
          alt_id: string | null;
          an: NonNullable<Json>;
          art: string | null;
          bestellung_id: string | null;
          betreff: string | null;
          dringend: boolean;
          eingang_am: string;
          erinnert: number;
          erledigt_am: string | null;
          erledigt_grund: string | null;
          erledigt_von: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          eskalation_am: string | null;
          frist_am: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          hat_anhang: boolean;
          id: string;
          kennung: string;
          ki_werte: NonNullable<Json>;
          kontakt_id: string | null;
          konversation_id: string | null;
          mandant: string;
          nachfassen: boolean;
          nummern: string[];
          offerte_id: string | null;
          outlook_id: string;
          postfach: string;
          postfach_person_id: string | null;
          projekt_id: string | null;
          reaktion_minuten: number | null;
          rechnung_id: string | null;
          service_fall_id: string | null;
          sichtbar: string;
          sortiert: string;
          sprache: string | null;
          stand: string;
          verkaufschance_id: string | null;
          verteilt_am: string | null;
          verteilt_von: string | null;
          vertretung_fuer: string | null;
          von_email: string | null;
          von_name: string | null;
          vorschau: string | null;
          vorschlag_id: string | null;
          warten_bis: string | null;
          web_link: string | null;
          zahlung_id: string | null;
          zurueck_am: string | null;
          zusammenfassung: string | null;
          zustaendig_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          abgeholt_von: string;
          alt_daten?: Json | null;
          alt_id?: string | null;
          an?: NonNullable<Json>;
          art?: string | null;
          bestellung_id?: string | null;
          betreff?: string | null;
          dringend?: boolean;
          eingang_am: string;
          erinnert?: number;
          erledigt_am?: string | null;
          erledigt_grund?: string | null;
          erledigt_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          eskalation_am?: string | null;
          frist_am?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          hat_anhang?: boolean;
          id?: string;
          kennung: string;
          ki_werte?: NonNullable<Json>;
          kontakt_id?: string | null;
          konversation_id?: string | null;
          mandant?: string;
          nachfassen?: boolean;
          nummern?: string[];
          offerte_id?: string | null;
          outlook_id: string;
          postfach: string;
          postfach_person_id?: string | null;
          projekt_id?: string | null;
          reaktion_minuten?: number | null;
          rechnung_id?: string | null;
          service_fall_id?: string | null;
          sichtbar?: string;
          sortiert?: string;
          sprache?: string | null;
          stand?: string;
          verkaufschance_id?: string | null;
          verteilt_am?: string | null;
          verteilt_von?: string | null;
          vertretung_fuer?: string | null;
          von_email?: string | null;
          von_name?: string | null;
          vorschau?: string | null;
          vorschlag_id?: string | null;
          warten_bis?: string | null;
          web_link?: string | null;
          zahlung_id?: string | null;
          zurueck_am?: string | null;
          zusammenfassung?: string | null;
          zustaendig_id?: string | null;
        };
        Update: {
          abgeholt_von?: string;
          alt_daten?: Json | null;
          alt_id?: string | null;
          an?: NonNullable<Json>;
          art?: string | null;
          bestellung_id?: string | null;
          betreff?: string | null;
          dringend?: boolean;
          eingang_am?: string;
          erinnert?: number;
          erledigt_am?: string | null;
          erledigt_grund?: string | null;
          erledigt_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          eskalation_am?: string | null;
          frist_am?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          hat_anhang?: boolean;
          id?: string;
          kennung?: string;
          ki_werte?: NonNullable<Json>;
          kontakt_id?: string | null;
          konversation_id?: string | null;
          mandant?: string;
          nachfassen?: boolean;
          nummern?: string[];
          offerte_id?: string | null;
          outlook_id?: string;
          postfach?: string;
          postfach_person_id?: string | null;
          projekt_id?: string | null;
          reaktion_minuten?: number | null;
          rechnung_id?: string | null;
          service_fall_id?: string | null;
          sichtbar?: string;
          sortiert?: string;
          sprache?: string | null;
          stand?: string;
          verkaufschance_id?: string | null;
          verteilt_am?: string | null;
          verteilt_von?: string | null;
          vertretung_fuer?: string | null;
          von_email?: string | null;
          von_name?: string | null;
          vorschau?: string | null;
          vorschlag_id?: string | null;
          warten_bis?: string | null;
          web_link?: string | null;
          zahlung_id?: string | null;
          zurueck_am?: string | null;
          zusammenfassung?: string | null;
          zustaendig_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "posteingang_abgeholt_von_fkey";
            columns: ["abgeholt_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "posteingang_abgeholt_von_fkey";
            columns: ["abgeholt_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posteingang_bestellung_id_fkey";
            columns: ["bestellung_id"];
            isOneToOne: false;
            referencedRelation: "bestellungen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posteingang_bestellung_id_fkey";
            columns: ["bestellung_id"];
            isOneToOne: false;
            referencedRelation: "bestellungen_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posteingang_erledigt_von_fkey";
            columns: ["erledigt_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "posteingang_erledigt_von_fkey";
            columns: ["erledigt_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posteingang_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posteingang_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posteingang_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posteingang_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posteingang_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "posteingang_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "posteingang_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "posteingang_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posteingang_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["offerte_id"];
          },
          {
            foreignKeyName: "posteingang_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posteingang_postfach_person_id_fkey";
            columns: ["postfach_person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "posteingang_postfach_person_id_fkey";
            columns: ["postfach_person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posteingang_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "posteingang_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posteingang_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "posteingang_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "posteingang_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "posteingang_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "posteingang_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posteingang_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "posteingang_rechnung_id_fkey";
            columns: ["rechnung_id"];
            isOneToOne: false;
            referencedRelation: "rechnungen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posteingang_rechnung_id_fkey";
            columns: ["rechnung_id"];
            isOneToOne: false;
            referencedRelation: "rechnungen_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posteingang_service_fall_id_fkey";
            columns: ["service_fall_id"];
            isOneToOne: false;
            referencedRelation: "service_faelle";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posteingang_service_fall_id_fkey";
            columns: ["service_fall_id"];
            isOneToOne: false;
            referencedRelation: "service_termine";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posteingang_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: false;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posteingang_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: false;
            referencedRelation: "verkaufschancen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posteingang_verteilt_von_fkey";
            columns: ["verteilt_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "posteingang_verteilt_von_fkey";
            columns: ["verteilt_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posteingang_vertretung_fuer_fkey";
            columns: ["vertretung_fuer"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "posteingang_vertretung_fuer_fkey";
            columns: ["vertretung_fuer"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posteingang_vorschlag_id_fkey";
            columns: ["vorschlag_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "posteingang_vorschlag_id_fkey";
            columns: ["vorschlag_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posteingang_zahlung_id_fkey";
            columns: ["zahlung_id"];
            isOneToOne: false;
            referencedRelation: "kreditor_zahlungen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posteingang_zustaendig_id_fkey";
            columns: ["zustaendig_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "posteingang_zustaendig_id_fkey";
            columns: ["zustaendig_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      posteingang_notizen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          erwaehnt: string[];
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          person_id: string;
          posteingang_id: string;
          text: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          erwaehnt?: string[];
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          person_id: string;
          posteingang_id: string;
          text: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          erwaehnt?: string[];
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          person_id?: string;
          posteingang_id?: string;
          text?: string;
        };
        Relationships: [
          {
            foreignKeyName: "posteingang_notizen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "posteingang_notizen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posteingang_notizen_posteingang_id_fkey";
            columns: ["posteingang_id"];
            isOneToOne: false;
            referencedRelation: "posteingang";
            referencedColumns: ["id"];
          },
        ];
      };
      posteingang_regeln: {
        Row: {
          absender: string;
          aktion: string;
          alt_daten: Json | null;
          alt_id: string | null;
          angelegt_von: string | null;
          art: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          person_id: string | null;
          postfach_person_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          absender: string;
          aktion: string;
          alt_daten?: Json | null;
          alt_id?: string | null;
          angelegt_von?: string | null;
          art?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          person_id?: string | null;
          postfach_person_id?: string | null;
        };
        Update: {
          absender?: string;
          aktion?: string;
          alt_daten?: Json | null;
          alt_id?: string | null;
          angelegt_von?: string | null;
          art?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          person_id?: string | null;
          postfach_person_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "posteingang_regeln_angelegt_von_fkey";
            columns: ["angelegt_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "posteingang_regeln_angelegt_von_fkey";
            columns: ["angelegt_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posteingang_regeln_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "posteingang_regeln_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posteingang_regeln_postfach_person_id_fkey";
            columns: ["postfach_person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "posteingang_regeln_postfach_person_id_fkey";
            columns: ["postfach_person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      preis_importe: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          dateiname: string | null;
          ergebnis: NonNullable<Json>;
          erledigt_am: string | null;
          erledigt_von: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          lieferant_id: string | null;
          quelle: string;
          status: string;
          zaehlung: NonNullable<Json>;
          zeilen: NonNullable<Json>;
          zuordnung: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          dateiname?: string | null;
          ergebnis?: NonNullable<Json>;
          erledigt_am?: string | null;
          erledigt_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          lieferant_id?: string | null;
          quelle: string;
          status?: string;
          zaehlung?: NonNullable<Json>;
          zeilen?: NonNullable<Json>;
          zuordnung?: NonNullable<Json>;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          dateiname?: string | null;
          ergebnis?: NonNullable<Json>;
          erledigt_am?: string | null;
          erledigt_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          lieferant_id?: string | null;
          quelle?: string;
          status?: string;
          zaehlung?: NonNullable<Json>;
          zeilen?: NonNullable<Json>;
          zuordnung?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "preis_importe_lieferant_id_fkey";
            columns: ["lieferant_id"];
            isOneToOne: false;
            referencedRelation: "lieferanten";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "preis_importe_lieferant_id_fkey";
            columns: ["lieferant_id"];
            isOneToOne: false;
            referencedRelation: "lieferanten_kennzahlen";
            referencedColumns: ["id"];
          },
        ];
      };
      preisverlauf: {
        Row: {
          alt: number | null;
          alt_daten: Json | null;
          alt_id: string | null;
          artikel_id: string;
          erstellt_am: string;
          erstellt_von: string | null;
          feld: string;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          lieferant_id: string | null;
          neu: number | null;
          person: string | null;
          quelle: string;
        };
        ComputedFields: never;
        Insert: {
          alt?: number | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          artikel_id: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          feld: string;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          lieferant_id?: string | null;
          neu?: number | null;
          person?: string | null;
          quelle?: string;
        };
        Update: {
          alt?: number | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          artikel_id?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          feld?: string;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          lieferant_id?: string | null;
          neu?: number | null;
          person?: string | null;
          quelle?: string;
        };
        Relationships: [
          {
            foreignKeyName: "preisverlauf_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "artikel";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "preisverlauf_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "artikel_stamm";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "preisverlauf_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "preisliste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "preisverlauf_lieferant_id_fkey";
            columns: ["lieferant_id"];
            isOneToOne: false;
            referencedRelation: "lieferanten";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "preisverlauf_lieferant_id_fkey";
            columns: ["lieferant_id"];
            isOneToOne: false;
            referencedRelation: "lieferanten_kennzahlen";
            referencedColumns: ["id"];
          },
        ];
      };
      preisvorlage_positionen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          artikel_id: string;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          menge: number;
          preisvorlage_id: string;
          reihenfolge: number;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          artikel_id: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          menge: number;
          preisvorlage_id: string;
          reihenfolge?: number;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          artikel_id?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          menge?: number;
          preisvorlage_id?: string;
          reihenfolge?: number;
        };
        Relationships: [
          {
            foreignKeyName: "preisvorlage_positionen_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "artikel";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "preisvorlage_positionen_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "artikel_stamm";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "preisvorlage_positionen_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "preisliste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "preisvorlage_positionen_preisvorlage_id_fkey";
            columns: ["preisvorlage_id"];
            isOneToOne: false;
            referencedRelation: "preisvorlagen";
            referencedColumns: ["id"];
          },
        ];
      };
      preisvorlagen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          name: string;
          quelle: string | null;
          system: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          name: string;
          quelle?: string | null;
          system?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          name?: string;
          quelle?: string | null;
          system?: string | null;
        };
        Relationships: [];
      };
      projekt_beteiligte: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          kontakt_id: string;
          notiz: string | null;
          projekt_id: string;
          rolle: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kontakt_id: string;
          notiz?: string | null;
          projekt_id: string;
          rolle: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kontakt_id?: string;
          notiz?: string | null;
          projekt_id?: string;
          rolle?: string;
        };
        Relationships: [
          {
            foreignKeyName: "projekt_beteiligte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekt_beteiligte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekt_beteiligte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekt_beteiligte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekt_beteiligte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "projekt_beteiligte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "projekt_beteiligte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "projekt_beteiligte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekt_beteiligte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "projekt_beteiligte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "projekt_beteiligte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "projekt_beteiligte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "projekt_beteiligte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekt_beteiligte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
        ];
      };
      projekt_maengel: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          art: string;
          erledigt_am: string | null;
          erledigt_notiz: string | null;
          erledigt_von: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          frist: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          ort: string | null;
          projekt_id: string;
          status: string;
          subunternehmer_id: string | null;
          text: string;
          verantwortlich_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          erledigt_am?: string | null;
          erledigt_notiz?: string | null;
          erledigt_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          frist?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          ort?: string | null;
          projekt_id: string;
          status?: string;
          subunternehmer_id?: string | null;
          text: string;
          verantwortlich_id?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          erledigt_am?: string | null;
          erledigt_notiz?: string | null;
          erledigt_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          frist?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          ort?: string | null;
          projekt_id?: string;
          status?: string;
          subunternehmer_id?: string | null;
          text?: string;
          verantwortlich_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "projekt_maengel_erledigt_von_fkey";
            columns: ["erledigt_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "projekt_maengel_erledigt_von_fkey";
            columns: ["erledigt_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekt_maengel_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "projekt_maengel_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekt_maengel_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "projekt_maengel_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "projekt_maengel_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "projekt_maengel_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "projekt_maengel_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekt_maengel_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "projekt_maengel_subunternehmer_id_fkey";
            columns: ["subunternehmer_id"];
            isOneToOne: false;
            referencedRelation: "subunternehmer";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekt_maengel_verantwortlich_id_fkey";
            columns: ["verantwortlich_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "projekt_maengel_verantwortlich_id_fkey";
            columns: ["verantwortlich_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      projekt_material: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          artikel_id: string | null;
          bezeichnung: string;
          einheit: string;
          entnommen: number;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          menge: number;
          notiz: string | null;
          projekt_id: string;
          quelle: string;
          reihenfolge: number;
          reserviert: number;
          seriennummern: string[];
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          artikel_id?: string | null;
          bezeichnung: string;
          einheit?: string;
          entnommen?: number;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          menge: number;
          notiz?: string | null;
          projekt_id: string;
          quelle?: string;
          reihenfolge?: number;
          reserviert?: number;
          seriennummern?: string[];
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          artikel_id?: string | null;
          bezeichnung?: string;
          einheit?: string;
          entnommen?: number;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          menge?: number;
          notiz?: string | null;
          projekt_id?: string;
          quelle?: string;
          reihenfolge?: number;
          reserviert?: number;
          seriennummern?: string[];
        };
        Relationships: [
          {
            foreignKeyName: "projekt_material_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "artikel";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekt_material_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "artikel_stamm";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekt_material_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "preisliste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekt_material_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "projekt_material_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekt_material_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "projekt_material_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "projekt_material_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "projekt_material_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "projekt_material_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekt_material_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
        ];
      };
      projekt_schritte: {
        Row: {
          ablauf_schritt_id: string | null;
          alt_daten: Json | null;
          alt_id: string | null;
          eingereicht_am: string | null;
          erledigt_am: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          frist: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          notiz: string | null;
          projekt_id: string;
          schluessel: string;
          stand: string;
        };
        ComputedFields: never;
        Insert: {
          ablauf_schritt_id?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          eingereicht_am?: string | null;
          erledigt_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          frist?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          notiz?: string | null;
          projekt_id: string;
          schluessel: string;
          stand?: string;
        };
        Update: {
          ablauf_schritt_id?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          eingereicht_am?: string | null;
          erledigt_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          frist?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          notiz?: string | null;
          projekt_id?: string;
          schluessel?: string;
          stand?: string;
        };
        Relationships: [
          {
            foreignKeyName: "projekt_schritte_ablauf_schritt_id_fkey";
            columns: ["ablauf_schritt_id"];
            isOneToOne: false;
            referencedRelation: "ablauf_schritte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekt_schritte_ablauf_schritt_id_fkey";
            columns: ["ablauf_schritt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["ablauf_schritt_id"];
          },
          {
            foreignKeyName: "projekt_schritte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "projekt_schritte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekt_schritte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "projekt_schritte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "projekt_schritte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "projekt_schritte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "projekt_schritte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekt_schritte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
        ];
      };
      projekte: {
        Row: {
          ablauf_vorlage_id: string | null;
          alt_daten: Json | null;
          alt_id: string | null;
          architekt: string | null;
          bau_status: string | null;
          bau_vorher: Json | null;
          baubeginn: string | null;
          bewilligungen: NonNullable<Json>;
          checkliste: NonNullable<Json>;
          elektriker: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          kontakt_id: string;
          mandant: string;
          material_status: string | null;
          nummer: string;
          objekt_id: string | null;
          offerte_id: string | null;
          soll_stunden: number | null;
          standort_id: string | null;
          status: string;
          titel: string | null;
          unterzeichnet_am: string | null;
          verantwortlich_id: string | null;
          verkaufschance_id: string | null;
          vertrag_sprache: string | null;
          vertragswert_rappen: number | null;
          werktage: number | null;
          werkvertrag: Json | null;
          zahlungskonditionen: string | null;
        };
        ComputedFields: never;
        Insert: {
          ablauf_vorlage_id?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          architekt?: string | null;
          bau_status?: string | null;
          bau_vorher?: Json | null;
          baubeginn?: string | null;
          bewilligungen?: NonNullable<Json>;
          checkliste?: NonNullable<Json>;
          elektriker?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kontakt_id: string;
          mandant?: string;
          material_status?: string | null;
          nummer: string;
          objekt_id?: string | null;
          offerte_id?: string | null;
          soll_stunden?: number | null;
          standort_id?: string | null;
          status?: string;
          titel?: string | null;
          unterzeichnet_am?: string | null;
          verantwortlich_id?: string | null;
          verkaufschance_id?: string | null;
          vertrag_sprache?: string | null;
          vertragswert_rappen?: number | null;
          werktage?: number | null;
          werkvertrag?: Json | null;
          zahlungskonditionen?: string | null;
        };
        Update: {
          ablauf_vorlage_id?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          architekt?: string | null;
          bau_status?: string | null;
          bau_vorher?: Json | null;
          baubeginn?: string | null;
          bewilligungen?: NonNullable<Json>;
          checkliste?: NonNullable<Json>;
          elektriker?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kontakt_id?: string;
          mandant?: string;
          material_status?: string | null;
          nummer?: string;
          objekt_id?: string | null;
          offerte_id?: string | null;
          soll_stunden?: number | null;
          standort_id?: string | null;
          status?: string;
          titel?: string | null;
          unterzeichnet_am?: string | null;
          verantwortlich_id?: string | null;
          verkaufschance_id?: string | null;
          vertrag_sprache?: string | null;
          vertragswert_rappen?: number | null;
          werktage?: number | null;
          werkvertrag?: Json | null;
          zahlungskonditionen?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "projekte_ablauf_vorlage_id_fkey";
            columns: ["ablauf_vorlage_id"];
            isOneToOne: false;
            referencedRelation: "ablauf_vorlagen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "projekte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "projekte_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "projekte_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["objekt_id"];
          },
          {
            foreignKeyName: "projekte_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "objekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekte_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["objekt_id"];
          },
          {
            foreignKeyName: "projekte_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekte_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["offerte_id"];
          },
          {
            foreignKeyName: "projekte_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekte_standort_id_fkey";
            columns: ["standort_id"];
            isOneToOne: false;
            referencedRelation: "standorte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekte_verantwortlich_id_fkey";
            columns: ["verantwortlich_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "projekte_verantwortlich_id_fkey";
            columns: ["verantwortlich_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekte_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: false;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekte_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: false;
            referencedRelation: "verkaufschancen";
            referencedColumns: ["id"];
          },
        ];
      };
      qualifikationen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          art: string;
          aussteller: string | null;
          bezeichnung: string | null;
          datei_pfad: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          erworben_am: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          gueltig_bis: string | null;
          id: string;
          kurs_id: string | null;
          notiz: string | null;
          person_id: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art: string;
          aussteller?: string | null;
          bezeichnung?: string | null;
          datei_pfad?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          erworben_am?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gueltig_bis?: string | null;
          id?: string;
          kurs_id?: string | null;
          notiz?: string | null;
          person_id: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          aussteller?: string | null;
          bezeichnung?: string | null;
          datei_pfad?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          erworben_am?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gueltig_bis?: string | null;
          id?: string;
          kurs_id?: string | null;
          notiz?: string | null;
          person_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "qualifikationen_kurs_id_fkey";
            columns: ["kurs_id"];
            isOneToOne: false;
            referencedRelation: "kurse";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "qualifikationen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "qualifikationen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      quellen_laeufe: {
        Row: {
          aktualisiert: number;
          alt_daten: Json | null;
          alt_id: string | null;
          beginn: string;
          ende: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          gelesen: number;
          geloescht_am: string | null;
          id: string;
          meldung: string | null;
          neu: number;
          ok: boolean | null;
          quelle: string;
        };
        ComputedFields: never;
        Insert: {
          aktualisiert?: number;
          alt_daten?: Json | null;
          alt_id?: string | null;
          beginn?: string;
          ende?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          gelesen?: number;
          geloescht_am?: string | null;
          id?: string;
          meldung?: string | null;
          neu?: number;
          ok?: boolean | null;
          quelle: string;
        };
        Update: {
          aktualisiert?: number;
          alt_daten?: Json | null;
          alt_id?: string | null;
          beginn?: string;
          ende?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          gelesen?: number;
          geloescht_am?: string | null;
          id?: string;
          meldung?: string | null;
          neu?: number;
          ok?: boolean | null;
          quelle?: string;
        };
        Relationships: [];
      };
      rapporte: {
        Row: {
          abgeschlossen_am: string | null;
          alt_daten: Json | null;
          alt_id: string | null;
          arbeiten: string | null;
          art: string;
          datum: string;
          einsatz_id: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          fotos: string[];
          fotos_werbung: boolean;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          mandant: string;
          material: NonNullable<Json>;
          montage_fertig: boolean;
          notiz_intern: string | null;
          nummer: string;
          person_id: string | null;
          projekt_id: string | null;
          pruefpunkte: NonNullable<Json>;
          rueckfrage: string | null;
          rueckfrage_am: string | null;
          schritte: NonNullable<Json>;
          seriennummern: NonNullable<Json>;
          service_fall_id: string | null;
          sicherheit: Json | null;
          team: string[];
          unterschrift_kunde: Json | null;
          verrechnung: string | null;
          visiert_am: string | null;
          visiert_von: string | null;
          vorbehalte: NonNullable<Json>;
          wartungsvertrag_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          abgeschlossen_am?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          arbeiten?: string | null;
          art?: string;
          datum: string;
          einsatz_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fotos?: string[];
          fotos_werbung?: boolean;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          material?: NonNullable<Json>;
          montage_fertig?: boolean;
          notiz_intern?: string | null;
          nummer?: string;
          person_id?: string | null;
          projekt_id?: string | null;
          pruefpunkte?: NonNullable<Json>;
          rueckfrage?: string | null;
          rueckfrage_am?: string | null;
          schritte?: NonNullable<Json>;
          seriennummern?: NonNullable<Json>;
          service_fall_id?: string | null;
          sicherheit?: Json | null;
          team?: string[];
          unterschrift_kunde?: Json | null;
          verrechnung?: string | null;
          visiert_am?: string | null;
          visiert_von?: string | null;
          vorbehalte?: NonNullable<Json>;
          wartungsvertrag_id?: string | null;
        };
        Update: {
          abgeschlossen_am?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          arbeiten?: string | null;
          art?: string;
          datum?: string;
          einsatz_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fotos?: string[];
          fotos_werbung?: boolean;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          material?: NonNullable<Json>;
          montage_fertig?: boolean;
          notiz_intern?: string | null;
          nummer?: string;
          person_id?: string | null;
          projekt_id?: string | null;
          pruefpunkte?: NonNullable<Json>;
          rueckfrage?: string | null;
          rueckfrage_am?: string | null;
          schritte?: NonNullable<Json>;
          seriennummern?: NonNullable<Json>;
          service_fall_id?: string | null;
          sicherheit?: Json | null;
          team?: string[];
          unterschrift_kunde?: Json | null;
          verrechnung?: string | null;
          visiert_am?: string | null;
          visiert_von?: string | null;
          vorbehalte?: NonNullable<Json>;
          wartungsvertrag_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "rapporte_einsatz_id_fkey";
            columns: ["einsatz_id"];
            isOneToOne: false;
            referencedRelation: "einsaetze";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rapporte_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "rapporte_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "rapporte_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rapporte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "rapporte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rapporte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "rapporte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "rapporte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "rapporte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "rapporte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rapporte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "rapporte_service_fall_id_fkey";
            columns: ["service_fall_id"];
            isOneToOne: false;
            referencedRelation: "service_faelle";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rapporte_service_fall_id_fkey";
            columns: ["service_fall_id"];
            isOneToOne: false;
            referencedRelation: "service_termine";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rapporte_visiert_von_fkey";
            columns: ["visiert_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "rapporte_visiert_von_fkey";
            columns: ["visiert_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rapporte_wartungsvertrag_id_fkey";
            columns: ["wartungsvertrag_id"];
            isOneToOne: false;
            referencedRelation: "wartungsvertraege";
            referencedColumns: ["id"];
          },
        ];
      };
      rechnung_ereignisse: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          art: string;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          person_id: string | null;
          rechnung_id: string;
          text: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          person_id?: string | null;
          rechnung_id: string;
          text: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          person_id?: string | null;
          rechnung_id?: string;
          text?: string;
        };
        Relationships: [
          {
            foreignKeyName: "rechnung_ereignisse_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "rechnung_ereignisse_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnung_ereignisse_rechnung_id_fkey";
            columns: ["rechnung_id"];
            isOneToOne: false;
            referencedRelation: "rechnungen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnung_ereignisse_rechnung_id_fkey";
            columns: ["rechnung_id"];
            isOneToOne: false;
            referencedRelation: "rechnungen_liste";
            referencedColumns: ["id"];
          },
        ];
      };
      rechnung_zahlungen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          betrag_rappen: number;
          datum: string;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          mandant: string;
          notiz: string | null;
          quelle: string;
          rechnung_id: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          betrag_rappen: number;
          datum?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          notiz?: string | null;
          quelle?: string;
          rechnung_id: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          betrag_rappen?: number;
          datum?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          notiz?: string | null;
          quelle?: string;
          rechnung_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "rechnung_zahlungen_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "rechnung_zahlungen_rechnung_id_fkey";
            columns: ["rechnung_id"];
            isOneToOne: false;
            referencedRelation: "rechnungen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnung_zahlungen_rechnung_id_fkey";
            columns: ["rechnung_id"];
            isOneToOne: false;
            referencedRelation: "rechnungen_liste";
            referencedColumns: ["id"];
          },
        ];
      };
      rechnungen: {
        Row: {
          abaninja_abgeglichen_am: string | null;
          abaninja_nummer: string | null;
          abaninja_offen_rappen: number | null;
          abaninja_status: string | null;
          abaninja_uuid: string | null;
          alt_daten: Json | null;
          alt_id: string | null;
          art: string;
          ausgebucht_art: string | null;
          ausgebucht_grund: string | null;
          ausgebucht_rappen: number;
          bezahlt_am: string | null;
          bezahlt_rappen: number;
          datum: string | null;
          dokument_id: string | null;
          erinnert_am: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          faellig_am: string | null;
          firma_id: string;
          geaendert_am: string;
          geloescht_am: string | null;
          gemahnt_am: string | null;
          id: string;
          inkl_mwst: boolean;
          kontakt_id: string;
          kunden_referenz: string | null;
          mahnfrist: string | null;
          mahnsperre_bis: string | null;
          mahnsperre_grund: string | null;
          mahnstufe: number;
          mandant: string;
          mwst_rappen: number;
          mwst_satz: number;
          netto_rappen: number;
          notiz: string | null;
          nummer: string | null;
          positionen: NonNullable<Json>;
          projekt_id: string | null;
          quelle: string;
          rapport_id: string | null;
          rechnung_an: Json | null;
          service_fall_id: string | null;
          sprache: string;
          status: string;
          storniert_grund: string | null;
          titel: string;
          total_rappen: number;
          versandweg: string;
          visum_am: string | null;
          visum_bemerkung: string | null;
          visum_von: string | null;
          wartungsvertrag_id: string | null;
          zahlungsplan_id: string | null;
          zusage_bis: string | null;
        };
        ComputedFields: never;
        Insert: {
          abaninja_abgeglichen_am?: string | null;
          abaninja_nummer?: string | null;
          abaninja_offen_rappen?: number | null;
          abaninja_status?: string | null;
          abaninja_uuid?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          art: string;
          ausgebucht_art?: string | null;
          ausgebucht_grund?: string | null;
          ausgebucht_rappen?: number;
          bezahlt_am?: string | null;
          bezahlt_rappen?: number;
          datum?: string | null;
          dokument_id?: string | null;
          erinnert_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          faellig_am?: string | null;
          firma_id: string;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gemahnt_am?: string | null;
          id?: string;
          inkl_mwst?: boolean;
          kontakt_id: string;
          kunden_referenz?: string | null;
          mahnfrist?: string | null;
          mahnsperre_bis?: string | null;
          mahnsperre_grund?: string | null;
          mahnstufe?: number;
          mandant?: string;
          mwst_rappen?: number;
          mwst_satz?: number;
          netto_rappen?: number;
          notiz?: string | null;
          nummer?: string | null;
          positionen?: NonNullable<Json>;
          projekt_id?: string | null;
          quelle?: string;
          rapport_id?: string | null;
          rechnung_an?: Json | null;
          service_fall_id?: string | null;
          sprache?: string;
          status?: string;
          storniert_grund?: string | null;
          titel: string;
          total_rappen?: number;
          versandweg?: string;
          visum_am?: string | null;
          visum_bemerkung?: string | null;
          visum_von?: string | null;
          wartungsvertrag_id?: string | null;
          zahlungsplan_id?: string | null;
          zusage_bis?: string | null;
        };
        Update: {
          abaninja_abgeglichen_am?: string | null;
          abaninja_nummer?: string | null;
          abaninja_offen_rappen?: number | null;
          abaninja_status?: string | null;
          abaninja_uuid?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          ausgebucht_art?: string | null;
          ausgebucht_grund?: string | null;
          ausgebucht_rappen?: number;
          bezahlt_am?: string | null;
          bezahlt_rappen?: number;
          datum?: string | null;
          dokument_id?: string | null;
          erinnert_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          faellig_am?: string | null;
          firma_id?: string;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gemahnt_am?: string | null;
          id?: string;
          inkl_mwst?: boolean;
          kontakt_id?: string;
          kunden_referenz?: string | null;
          mahnfrist?: string | null;
          mahnsperre_bis?: string | null;
          mahnsperre_grund?: string | null;
          mahnstufe?: number;
          mandant?: string;
          mwst_rappen?: number;
          mwst_satz?: number;
          netto_rappen?: number;
          notiz?: string | null;
          nummer?: string | null;
          positionen?: NonNullable<Json>;
          projekt_id?: string | null;
          quelle?: string;
          rapport_id?: string | null;
          rechnung_an?: Json | null;
          service_fall_id?: string | null;
          sprache?: string;
          status?: string;
          storniert_grund?: string | null;
          titel?: string;
          total_rappen?: number;
          versandweg?: string;
          visum_am?: string | null;
          visum_bemerkung?: string | null;
          visum_von?: string | null;
          wartungsvertrag_id?: string | null;
          zahlungsplan_id?: string | null;
          zusage_bis?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "rechnungen_dokument_id_fkey";
            columns: ["dokument_id"];
            isOneToOne: false;
            referencedRelation: "dokumente";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_firma_id_fkey";
            columns: ["firma_id"];
            isOneToOne: false;
            referencedRelation: "firmen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "rechnungen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "rechnungen_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "rechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "rechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "rechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "rechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "rechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "rechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "rechnungen_rapport_id_fkey";
            columns: ["rapport_id"];
            isOneToOne: false;
            referencedRelation: "offene_service_rapporte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_rapport_id_fkey";
            columns: ["rapport_id"];
            isOneToOne: false;
            referencedRelation: "rapporte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_rapport_id_fkey";
            columns: ["rapport_id"];
            isOneToOne: false;
            referencedRelation: "rapporte_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_service_fall_id_fkey";
            columns: ["service_fall_id"];
            isOneToOne: false;
            referencedRelation: "service_faelle";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_service_fall_id_fkey";
            columns: ["service_fall_id"];
            isOneToOne: false;
            referencedRelation: "service_termine";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_visum_von_fkey";
            columns: ["visum_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "rechnungen_visum_von_fkey";
            columns: ["visum_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_wartungsvertrag_id_fkey";
            columns: ["wartungsvertrag_id"];
            isOneToOne: false;
            referencedRelation: "wartungsvertraege";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_zahlungsplan_id_fkey";
            columns: ["zahlungsplan_id"];
            isOneToOne: false;
            referencedRelation: "offene_tranchen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_zahlungsplan_id_fkey";
            columns: ["zahlungsplan_id"];
            isOneToOne: false;
            referencedRelation: "zahlungsplan";
            referencedColumns: ["id"];
          },
        ];
      };
      regionen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          name: string;
          nummer: number;
          plz_regeln: NonNullable<Json>;
          standort_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          name: string;
          nummer: number;
          plz_regeln?: NonNullable<Json>;
          standort_id?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          name?: string;
          nummer?: number;
          plz_regeln?: NonNullable<Json>;
          standort_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "regionen_standort_id_fkey";
            columns: ["standort_id"];
            isOneToOne: false;
            referencedRelation: "standorte";
            referencedColumns: ["id"];
          },
        ];
      };
      ressourcen_eintraege: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          art: string;
          datum: string;
          dokument_id: string | null;
          ergebnis: string | null;
          erledigt_am: string | null;
          erledigung: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          fahrzeug_id: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          geraet_id: string | null;
          id: string;
          km: number | null;
          kosten_rappen: number | null;
          liter: number | null;
          naechste_am: string | null;
          person_id: string | null;
          stand: string | null;
          text: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art: string;
          datum?: string;
          dokument_id?: string | null;
          ergebnis?: string | null;
          erledigt_am?: string | null;
          erledigung?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fahrzeug_id?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          geraet_id?: string | null;
          id?: string;
          km?: number | null;
          kosten_rappen?: number | null;
          liter?: number | null;
          naechste_am?: string | null;
          person_id?: string | null;
          stand?: string | null;
          text?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          datum?: string;
          dokument_id?: string | null;
          ergebnis?: string | null;
          erledigt_am?: string | null;
          erledigung?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fahrzeug_id?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          geraet_id?: string | null;
          id?: string;
          km?: number | null;
          kosten_rappen?: number | null;
          liter?: number | null;
          naechste_am?: string | null;
          person_id?: string | null;
          stand?: string | null;
          text?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "ressourcen_eintraege_dokument_id_fkey";
            columns: ["dokument_id"];
            isOneToOne: false;
            referencedRelation: "dokumente";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ressourcen_eintraege_fahrzeug_id_fkey";
            columns: ["fahrzeug_id"];
            isOneToOne: false;
            referencedRelation: "fahrzeuge";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ressourcen_eintraege_geraet_id_fkey";
            columns: ["geraet_id"];
            isOneToOne: false;
            referencedRelation: "geraete";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ressourcen_eintraege_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "ressourcen_eintraege_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      ressourcen_reservierungen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          art: string;
          bis: string;
          einsatz_id: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          fahrzeug_id: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          geraet_id: string | null;
          id: string;
          person_id: string | null;
          projekt_id: string | null;
          von: string;
          zweck: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          bis: string;
          einsatz_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fahrzeug_id?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          geraet_id?: string | null;
          id?: string;
          person_id?: string | null;
          projekt_id?: string | null;
          von: string;
          zweck?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          bis?: string;
          einsatz_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fahrzeug_id?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          geraet_id?: string | null;
          id?: string;
          person_id?: string | null;
          projekt_id?: string | null;
          von?: string;
          zweck?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "ressourcen_reservierungen_einsatz_id_fkey";
            columns: ["einsatz_id"];
            isOneToOne: false;
            referencedRelation: "einsaetze";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ressourcen_reservierungen_fahrzeug_id_fkey";
            columns: ["fahrzeug_id"];
            isOneToOne: false;
            referencedRelation: "fahrzeuge";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ressourcen_reservierungen_geraet_id_fkey";
            columns: ["geraet_id"];
            isOneToOne: false;
            referencedRelation: "geraete";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ressourcen_reservierungen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "ressourcen_reservierungen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ressourcen_reservierungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ressourcen_reservierungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ressourcen_reservierungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ressourcen_reservierungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ressourcen_reservierungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ressourcen_reservierungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ressourcen_reservierungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ressourcen_reservierungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
        ];
      };
      rollen: {
        Row: {
          aktiv: boolean;
          alt_daten: Json | null;
          alt_id: string | null;
          ansicht: string;
          bereiche: string[];
          beschreibung_de: string | null;
          beschreibung_fr: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          name_de: string;
          name_fr: string;
          rechte: string[];
          reihenfolge: number;
          schluessel: string;
        };
        ComputedFields: never;
        Insert: {
          aktiv?: boolean;
          alt_daten?: Json | null;
          alt_id?: string | null;
          ansicht?: string;
          bereiche?: string[];
          beschreibung_de?: string | null;
          beschreibung_fr?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          name_de: string;
          name_fr: string;
          rechte?: string[];
          reihenfolge?: number;
          schluessel: string;
        };
        Update: {
          aktiv?: boolean;
          alt_daten?: Json | null;
          alt_id?: string | null;
          ansicht?: string;
          bereiche?: string[];
          beschreibung_de?: string | null;
          beschreibung_fr?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          name_de?: string;
          name_fr?: string;
          rechte?: string[];
          reihenfolge?: number;
          schluessel?: string;
        };
        Relationships: [];
      };
      rueckmeldungen: {
        Row: {
          abgeschlossen_am: string | null;
          alt_daten: Json | null;
          alt_id: string | null;
          antwort: string | null;
          antwort_von: string | null;
          beantwortet_am: string | null;
          bereich: string | null;
          eingeschaetzt_am: string | null;
          einschaetzung: Json | null;
          entscheid: string | null;
          entscheid_notiz: string | null;
          entschieden_am: string | null;
          entschieden_von: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          erwartet: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          nummer: number | null;
          person_id: string | null;
          prio: string;
          status: string;
          text: string;
          titel: string | null;
          umgebung: string | null;
          umgesetzt_in: string | null;
        };
        ComputedFields: never;
        Insert: {
          abgeschlossen_am?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          antwort?: string | null;
          antwort_von?: string | null;
          beantwortet_am?: string | null;
          bereich?: string | null;
          eingeschaetzt_am?: string | null;
          einschaetzung?: Json | null;
          entscheid?: string | null;
          entscheid_notiz?: string | null;
          entschieden_am?: string | null;
          entschieden_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          erwartet?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          nummer?: number | null;
          person_id?: string | null;
          prio?: string;
          status?: string;
          text: string;
          titel?: string | null;
          umgebung?: string | null;
          umgesetzt_in?: string | null;
        };
        Update: {
          abgeschlossen_am?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          antwort?: string | null;
          antwort_von?: string | null;
          beantwortet_am?: string | null;
          bereich?: string | null;
          eingeschaetzt_am?: string | null;
          einschaetzung?: Json | null;
          entscheid?: string | null;
          entscheid_notiz?: string | null;
          entschieden_am?: string | null;
          entschieden_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          erwartet?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          nummer?: number | null;
          person_id?: string | null;
          prio?: string;
          status?: string;
          text?: string;
          titel?: string | null;
          umgebung?: string | null;
          umgesetzt_in?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "rueckmeldungen_entschieden_von_fkey";
            columns: ["entschieden_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "rueckmeldungen_entschieden_von_fkey";
            columns: ["entschieden_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rueckmeldungen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "rueckmeldungen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      schreibstile: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          anzahl: number;
          beispiele: NonNullable<Json>;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          person_id: string | null;
          regeln: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          anzahl?: number;
          beispiele?: NonNullable<Json>;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          person_id?: string | null;
          regeln?: NonNullable<Json>;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          anzahl?: number;
          beispiele?: NonNullable<Json>;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          person_id?: string | null;
          regeln?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "schreibstile_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "schreibstile_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      service_faelle: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          anlage_id: string | null;
          auswirkung: string | null;
          beschreibung: string | null;
          checkliste: NonNullable<Json>;
          dauer_minuten: number | null;
          erledigt_am: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          eskalation: number;
          fehlercode: string | null;
          garantie: boolean | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          kategorie: string | null;
          komponente: string | null;
          kontakt_id: string | null;
          mandant: string;
          meldung: Json | null;
          nummer: string;
          objekt_id: string | null;
          person_id: string | null;
          prioritaet: string | null;
          projekt_id: string | null;
          quelle: string;
          reaktion_am: string | null;
          reaktion_bis: string | null;
          status: string;
          team: string[];
          termin_am: string | null;
          titel: string;
          verlauf: NonNullable<Json>;
          vor_ort_name: string | null;
          vor_ort_telefon: string | null;
          zugang: string | null;
          zugeteilt_am: string | null;
          zuordnung: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          anlage_id?: string | null;
          auswirkung?: string | null;
          beschreibung?: string | null;
          checkliste?: NonNullable<Json>;
          dauer_minuten?: number | null;
          erledigt_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          eskalation?: number;
          fehlercode?: string | null;
          garantie?: boolean | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kategorie?: string | null;
          komponente?: string | null;
          kontakt_id?: string | null;
          mandant?: string;
          meldung?: Json | null;
          nummer: string;
          objekt_id?: string | null;
          person_id?: string | null;
          prioritaet?: string | null;
          projekt_id?: string | null;
          quelle?: string;
          reaktion_am?: string | null;
          reaktion_bis?: string | null;
          status?: string;
          team?: string[];
          termin_am?: string | null;
          titel: string;
          verlauf?: NonNullable<Json>;
          vor_ort_name?: string | null;
          vor_ort_telefon?: string | null;
          zugang?: string | null;
          zugeteilt_am?: string | null;
          zuordnung?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          anlage_id?: string | null;
          auswirkung?: string | null;
          beschreibung?: string | null;
          checkliste?: NonNullable<Json>;
          dauer_minuten?: number | null;
          erledigt_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          eskalation?: number;
          fehlercode?: string | null;
          garantie?: boolean | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kategorie?: string | null;
          komponente?: string | null;
          kontakt_id?: string | null;
          mandant?: string;
          meldung?: Json | null;
          nummer?: string;
          objekt_id?: string | null;
          person_id?: string | null;
          prioritaet?: string | null;
          projekt_id?: string | null;
          quelle?: string;
          reaktion_am?: string | null;
          reaktion_bis?: string | null;
          status?: string;
          team?: string[];
          termin_am?: string | null;
          titel?: string;
          verlauf?: NonNullable<Json>;
          vor_ort_name?: string | null;
          vor_ort_telefon?: string | null;
          zugang?: string | null;
          zugeteilt_am?: string | null;
          zuordnung?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "service_faelle_anlage_id_fkey";
            columns: ["anlage_id"];
            isOneToOne: false;
            referencedRelation: "anlagen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_faelle_anlage_id_fkey";
            columns: ["anlage_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["anlage_id"];
          },
          {
            foreignKeyName: "service_faelle_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_faelle_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_faelle_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_faelle_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_faelle_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "service_faelle_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "service_faelle_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "service_faelle_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["objekt_id"];
          },
          {
            foreignKeyName: "service_faelle_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "objekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_faelle_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["objekt_id"];
          },
          {
            foreignKeyName: "service_faelle_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "service_faelle_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_faelle_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "service_faelle_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_faelle_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "service_faelle_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "service_faelle_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "service_faelle_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "service_faelle_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_faelle_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
        ];
      };
      sharepoint_ordner: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          kontakt_id: string | null;
          name: string;
          ordner_id: string;
          unterordner: NonNullable<Json>;
          url: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kontakt_id?: string | null;
          name: string;
          ordner_id: string;
          unterordner?: NonNullable<Json>;
          url?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kontakt_id?: string | null;
          name?: string;
          ordner_id?: string;
          unterordner?: NonNullable<Json>;
          url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "sharepoint_ordner_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sharepoint_ordner_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sharepoint_ordner_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sharepoint_ordner_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sharepoint_ordner_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "sharepoint_ordner_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
        ];
      };
      sicherungen: {
        Row: {
          anzahl: NonNullable<Json>;
          art: string;
          begonnen_am: string;
          bytes: number | null;
          fehler: string | null;
          fertig_am: string | null;
          id: string;
          pfad: string | null;
          sharepoint: Json | null;
          slot: string;
          status: string;
          von: string | null;
          von_name: string | null;
          wiederhergestellt_am: string | null;
          wiederhergestellt_anzahl: Json | null;
          wiederhergestellt_von: string | null;
        };
        ComputedFields: never;
        Insert: {
          anzahl?: NonNullable<Json>;
          art: string;
          begonnen_am?: string;
          bytes?: number | null;
          fehler?: string | null;
          fertig_am?: string | null;
          id?: string;
          pfad?: string | null;
          sharepoint?: Json | null;
          slot: string;
          status?: string;
          von?: string | null;
          von_name?: string | null;
          wiederhergestellt_am?: string | null;
          wiederhergestellt_anzahl?: Json | null;
          wiederhergestellt_von?: string | null;
        };
        Update: {
          anzahl?: NonNullable<Json>;
          art?: string;
          begonnen_am?: string;
          bytes?: number | null;
          fehler?: string | null;
          fertig_am?: string | null;
          id?: string;
          pfad?: string | null;
          sharepoint?: Json | null;
          slot?: string;
          status?: string;
          von?: string | null;
          von_name?: string | null;
          wiederhergestellt_am?: string | null;
          wiederhergestellt_anzahl?: Json | null;
          wiederhergestellt_von?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "sicherungen_von_fkey";
            columns: ["von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "sicherungen_von_fkey";
            columns: ["von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      signaturen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          html: string;
          id: string;
          person_id: string | null;
          sprache: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          html: string;
          id?: string;
          person_id?: string | null;
          sprache?: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          html?: string;
          id?: string;
          person_id?: string | null;
          sprache?: string;
        };
        Relationships: [
          {
            foreignKeyName: "signaturen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "signaturen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      social_posts: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          bilder: NonNullable<Json>;
          datum: string | null;
          details: NonNullable<Json>;
          ergebnis: NonNullable<Json>;
          erstellt_am: string;
          erstellt_von: string | null;
          format: string | null;
          freigegeben_am: string | null;
          freigegeben_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          geplant_am: string | null;
          id: string;
          idee: string | null;
          kampagne_id: string | null;
          mandant: string;
          netzwerke: string[];
          sprache: string | null;
          status: string;
          texte: NonNullable<Json>;
          thema: string | null;
          verfasst_von: string | null;
          veroeffentlicht_am: string | null;
          zeit: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bilder?: NonNullable<Json>;
          datum?: string | null;
          details?: NonNullable<Json>;
          ergebnis?: NonNullable<Json>;
          erstellt_am?: string;
          erstellt_von?: string | null;
          format?: string | null;
          freigegeben_am?: string | null;
          freigegeben_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          geplant_am?: string | null;
          id?: string;
          idee?: string | null;
          kampagne_id?: string | null;
          mandant?: string;
          netzwerke?: string[];
          sprache?: string | null;
          status?: string;
          texte?: NonNullable<Json>;
          thema?: string | null;
          verfasst_von?: string | null;
          veroeffentlicht_am?: string | null;
          zeit?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bilder?: NonNullable<Json>;
          datum?: string | null;
          details?: NonNullable<Json>;
          ergebnis?: NonNullable<Json>;
          erstellt_am?: string;
          erstellt_von?: string | null;
          format?: string | null;
          freigegeben_am?: string | null;
          freigegeben_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          geplant_am?: string | null;
          id?: string;
          idee?: string | null;
          kampagne_id?: string | null;
          mandant?: string;
          netzwerke?: string[];
          sprache?: string | null;
          status?: string;
          texte?: NonNullable<Json>;
          thema?: string | null;
          verfasst_von?: string | null;
          veroeffentlicht_am?: string | null;
          zeit?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "social_posts_freigegeben_von_fkey";
            columns: ["freigegeben_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "social_posts_freigegeben_von_fkey";
            columns: ["freigegeben_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_posts_kampagne_id_fkey";
            columns: ["kampagne_id"];
            isOneToOne: false;
            referencedRelation: "marketing_kampagnen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_posts_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
        ];
      };
      spesen: {
        Row: {
          abgelehnt_grund: string | null;
          alt_daten: Json | null;
          alt_id: string | null;
          art: string;
          ausbezahlt_am: string | null;
          ausbezahlt_mit: string | null;
          ausbezahlt_von: string | null;
          auszahlung_id: string | null;
          beleg_id: string | null;
          betrag_rappen: number;
          bezahlt_mit: string;
          datum: string;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          geprueft_am: string | null;
          geprueft_von: string | null;
          id: string;
          kategorie: string;
          km: number | null;
          km_satz_rappen: number | null;
          mail: Json | null;
          mandant: string;
          mwst_rappen: number | null;
          mwst_satz: number | null;
          notiz: string | null;
          person_id: string | null;
          personen: number | null;
          projekt_id: string | null;
          rueckfrage: string | null;
          rueckfrage_am: string | null;
          status: string;
          storniert_am: string | null;
          storniert_grund: string | null;
          storniert_von: string | null;
          strecke: string | null;
          verlauf: NonNullable<Json>;
          waehrung: string;
          zweck: string | null;
        };
        ComputedFields: never;
        Insert: {
          abgelehnt_grund?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          ausbezahlt_am?: string | null;
          ausbezahlt_mit?: string | null;
          ausbezahlt_von?: string | null;
          auszahlung_id?: string | null;
          beleg_id?: string | null;
          betrag_rappen: number;
          bezahlt_mit?: string;
          datum: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          geprueft_am?: string | null;
          geprueft_von?: string | null;
          id?: string;
          kategorie: string;
          km?: number | null;
          km_satz_rappen?: number | null;
          mail?: Json | null;
          mandant?: string;
          mwst_rappen?: number | null;
          mwst_satz?: number | null;
          notiz?: string | null;
          person_id?: string | null;
          personen?: number | null;
          projekt_id?: string | null;
          rueckfrage?: string | null;
          rueckfrage_am?: string | null;
          status?: string;
          storniert_am?: string | null;
          storniert_grund?: string | null;
          storniert_von?: string | null;
          strecke?: string | null;
          verlauf?: NonNullable<Json>;
          waehrung?: string;
          zweck?: string | null;
        };
        Update: {
          abgelehnt_grund?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          ausbezahlt_am?: string | null;
          ausbezahlt_mit?: string | null;
          ausbezahlt_von?: string | null;
          auszahlung_id?: string | null;
          beleg_id?: string | null;
          betrag_rappen?: number;
          bezahlt_mit?: string;
          datum?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          geprueft_am?: string | null;
          geprueft_von?: string | null;
          id?: string;
          kategorie?: string;
          km?: number | null;
          km_satz_rappen?: number | null;
          mail?: Json | null;
          mandant?: string;
          mwst_rappen?: number | null;
          mwst_satz?: number | null;
          notiz?: string | null;
          person_id?: string | null;
          personen?: number | null;
          projekt_id?: string | null;
          rueckfrage?: string | null;
          rueckfrage_am?: string | null;
          status?: string;
          storniert_am?: string | null;
          storniert_grund?: string | null;
          storniert_von?: string | null;
          strecke?: string | null;
          verlauf?: NonNullable<Json>;
          waehrung?: string;
          zweck?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "spesen_auszahlung_fk";
            columns: ["auszahlung_id"];
            isOneToOne: false;
            referencedRelation: "spesen_auszahlungen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "spesen_auszahlung_fk";
            columns: ["auszahlung_id"];
            isOneToOne: false;
            referencedRelation: "spesen_auszahlungen_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "spesen_beleg_id_fkey";
            columns: ["beleg_id"];
            isOneToOne: false;
            referencedRelation: "dokumente";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "spesen_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "spesen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "spesen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "spesen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "spesen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "spesen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "spesen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "spesen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "spesen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "spesen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "spesen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
        ];
      };
      spesen_auszahlungen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          anzahl: number;
          art: string;
          datum: string;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          mandant: string;
          notiz: string | null;
          personen: number;
          titel: string;
          total_rappen: number;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          anzahl?: number;
          art: string;
          datum: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          notiz?: string | null;
          personen?: number;
          titel: string;
          total_rappen?: number;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          anzahl?: number;
          art?: string;
          datum?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          notiz?: string | null;
          personen?: number;
          titel?: string;
          total_rappen?: number;
        };
        Relationships: [
          {
            foreignKeyName: "spesen_auszahlungen_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
        ];
      };
      standorte: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          firma_id: string;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          kuerzel: string;
          name: string;
          ort: string | null;
          plz: string | null;
          sprache: string;
          strasse: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          firma_id: string;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kuerzel: string;
          name: string;
          ort?: string | null;
          plz?: string | null;
          sprache?: string;
          strasse?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          firma_id?: string;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kuerzel?: string;
          name?: string;
          ort?: string | null;
          plz?: string | null;
          sprache?: string;
          strasse?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "standorte_firma_id_fkey";
            columns: ["firma_id"];
            isOneToOne: false;
            referencedRelation: "firmen";
            referencedColumns: ["id"];
          },
        ];
      };
      submission_referenzen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          ansprechperson: string | null;
          auftraggeber: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          freigegeben: boolean;
          geaendert_am: string;
          gebaeude: string | null;
          geloescht_am: string | null;
          id: string;
          jahr: number | null;
          leistung_kwp: number | null;
          notiz: string | null;
          ort: string | null;
          projekt_id: string | null;
          sprache: string;
          telefon: string | null;
          titel: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          ansprechperson?: string | null;
          auftraggeber?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          freigegeben?: boolean;
          geaendert_am?: string;
          gebaeude?: string | null;
          geloescht_am?: string | null;
          id?: string;
          jahr?: number | null;
          leistung_kwp?: number | null;
          notiz?: string | null;
          ort?: string | null;
          projekt_id?: string | null;
          sprache?: string;
          telefon?: string | null;
          titel: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          ansprechperson?: string | null;
          auftraggeber?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          freigegeben?: boolean;
          geaendert_am?: string;
          gebaeude?: string | null;
          geloescht_am?: string | null;
          id?: string;
          jahr?: number | null;
          leistung_kwp?: number | null;
          notiz?: string | null;
          ort?: string | null;
          projekt_id?: string | null;
          sprache?: string;
          telefon?: string | null;
          titel?: string;
        };
        Relationships: [
          {
            foreignKeyName: "submission_referenzen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "submission_referenzen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "submission_referenzen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "submission_referenzen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "submission_referenzen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "submission_referenzen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "submission_referenzen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "submission_referenzen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
        ];
      };
      subunternehmer: {
        Row: {
          aktiv: boolean;
          alt_daten: Json | null;
          alt_id: string | null;
          email: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          gewerk: string | null;
          id: string;
          kontakt_id: string | null;
          name: string;
          notiz: string | null;
          sprache: string;
          telefon: string | null;
        };
        ComputedFields: never;
        Insert: {
          aktiv?: boolean;
          alt_daten?: Json | null;
          alt_id?: string | null;
          email?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gewerk?: string | null;
          id?: string;
          kontakt_id?: string | null;
          name: string;
          notiz?: string | null;
          sprache?: string;
          telefon?: string | null;
        };
        Update: {
          aktiv?: boolean;
          alt_daten?: Json | null;
          alt_id?: string | null;
          email?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gewerk?: string | null;
          id?: string;
          kontakt_id?: string | null;
          name?: string;
          notiz?: string | null;
          sprache?: string;
          telefon?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "subunternehmer_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "subunternehmer_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "subunternehmer_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "subunternehmer_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "subunternehmer_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "subunternehmer_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
        ];
      };
      subunternehmer_auftraege: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          angefragt_am: string | null;
          bestaetigt_am: string | null;
          betrag_rappen: number | null;
          bewertung_preis: number | null;
          bewertung_qualitaet: number | null;
          bewertung_termin: number | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          leistung: string;
          notiz: string | null;
          projekt_id: string;
          status: string;
          subunternehmer_id: string;
          termin_bis: string | null;
          termin_von: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          angefragt_am?: string | null;
          bestaetigt_am?: string | null;
          betrag_rappen?: number | null;
          bewertung_preis?: number | null;
          bewertung_qualitaet?: number | null;
          bewertung_termin?: number | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          leistung: string;
          notiz?: string | null;
          projekt_id: string;
          status?: string;
          subunternehmer_id: string;
          termin_bis?: string | null;
          termin_von?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          angefragt_am?: string | null;
          bestaetigt_am?: string | null;
          betrag_rappen?: number | null;
          bewertung_preis?: number | null;
          bewertung_qualitaet?: number | null;
          bewertung_termin?: number | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          leistung?: string;
          notiz?: string | null;
          projekt_id?: string;
          status?: string;
          subunternehmer_id?: string;
          termin_bis?: string | null;
          termin_von?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "subunternehmer_auftraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "subunternehmer_auftraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "subunternehmer_auftraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "subunternehmer_auftraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "subunternehmer_auftraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "subunternehmer_auftraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "subunternehmer_auftraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "subunternehmer_auftraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "subunternehmer_auftraege_subunternehmer_id_fkey";
            columns: ["subunternehmer_id"];
            isOneToOne: false;
            referencedRelation: "subunternehmer";
            referencedColumns: ["id"];
          },
        ];
      };
      tag_verschoben: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          bis: string;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          person_id: string;
          schluessel: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bis: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          person_id?: string;
          schluessel: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bis?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          person_id?: string;
          schluessel?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tag_verschoben_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "tag_verschoben_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      verkaufschancen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          besichtigung: Json | null;
          eingang_am: string | null;
          empfohlen_von: string | null;
          erinnert_am: string | null;
          erledigt: boolean | null;
          erreichbarkeit: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          erstkontakt_am: string | null;
          erstkontakt_standort: string | null;
          eskaliert_am: string | null;
          finanzierung: string | null;
          foerderung: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          herkunft: NonNullable<Json>;
          herkunft_code: string | null;
          id: string;
          interesse: string[];
          kampagne_id: string | null;
          kommentar_kunde: string | null;
          kontakt_id: string;
          luftbild: Json | null;
          mandant: string;
          notiz_intern: string | null;
          nummer: string;
          objekt_id: string | null;
          offerte_hinweis: string | null;
          offerte_hinweis_von: string | null;
          offerte_rueckfrage: string | null;
          offerte_seit: string | null;
          offerte_status: string | null;
          offerte_von: string | null;
          outlook: Json | null;
          quelle: string | null;
          region_id: string | null;
          standort_id: string | null;
          stufe: string;
          termin_am: string | null;
          termin_bestaetigt: Json | null;
          termin_dauer_min: number | null;
          termin_link: string | null;
          termin_link_bis: string | null;
          tour_person_id: string | null;
          verlauf_text: string | null;
          verlustgrund: string | null;
          wiedervorlage_am: string | null;
          wiedervorlage_grund: string | null;
          zeithorizont: string | null;
          zugewiesen_von: string | null;
          zur_offerte_am: string | null;
          zustaendig: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          besichtigung?: Json | null;
          eingang_am?: string | null;
          empfohlen_von?: string | null;
          erinnert_am?: string | null;
          erledigt?: boolean | null;
          erreichbarkeit?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          erstkontakt_am?: string | null;
          erstkontakt_standort?: string | null;
          eskaliert_am?: string | null;
          finanzierung?: string | null;
          foerderung?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          herkunft?: NonNullable<Json>;
          herkunft_code?: string | null;
          id?: string;
          interesse?: string[];
          kampagne_id?: string | null;
          kommentar_kunde?: string | null;
          kontakt_id: string;
          luftbild?: Json | null;
          mandant?: string;
          notiz_intern?: string | null;
          nummer?: string;
          objekt_id?: string | null;
          offerte_hinweis?: string | null;
          offerte_hinweis_von?: string | null;
          offerte_rueckfrage?: string | null;
          offerte_seit?: string | null;
          offerte_status?: string | null;
          offerte_von?: string | null;
          outlook?: Json | null;
          quelle?: string | null;
          region_id?: string | null;
          standort_id?: string | null;
          stufe?: string;
          termin_am?: string | null;
          termin_bestaetigt?: Json | null;
          termin_dauer_min?: number | null;
          termin_link?: string | null;
          termin_link_bis?: string | null;
          tour_person_id?: string | null;
          verlauf_text?: string | null;
          verlustgrund?: string | null;
          wiedervorlage_am?: string | null;
          wiedervorlage_grund?: string | null;
          zeithorizont?: string | null;
          zugewiesen_von?: string | null;
          zur_offerte_am?: string | null;
          zustaendig?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          besichtigung?: Json | null;
          eingang_am?: string | null;
          empfohlen_von?: string | null;
          erinnert_am?: string | null;
          erledigt?: boolean | null;
          erreichbarkeit?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          erstkontakt_am?: string | null;
          erstkontakt_standort?: string | null;
          eskaliert_am?: string | null;
          finanzierung?: string | null;
          foerderung?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          herkunft?: NonNullable<Json>;
          herkunft_code?: string | null;
          id?: string;
          interesse?: string[];
          kampagne_id?: string | null;
          kommentar_kunde?: string | null;
          kontakt_id?: string;
          luftbild?: Json | null;
          mandant?: string;
          notiz_intern?: string | null;
          nummer?: string;
          objekt_id?: string | null;
          offerte_hinweis?: string | null;
          offerte_hinweis_von?: string | null;
          offerte_rueckfrage?: string | null;
          offerte_seit?: string | null;
          offerte_status?: string | null;
          offerte_von?: string | null;
          outlook?: Json | null;
          quelle?: string | null;
          region_id?: string | null;
          standort_id?: string | null;
          stufe?: string;
          termin_am?: string | null;
          termin_bestaetigt?: Json | null;
          termin_dauer_min?: number | null;
          termin_link?: string | null;
          termin_link_bis?: string | null;
          tour_person_id?: string | null;
          verlauf_text?: string | null;
          verlustgrund?: string | null;
          wiedervorlage_am?: string | null;
          wiedervorlage_grund?: string | null;
          zeithorizont?: string | null;
          zugewiesen_von?: string | null;
          zur_offerte_am?: string | null;
          zustaendig?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "verkaufschancen_empfohlen_von_fkey";
            columns: ["empfohlen_von"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "verkaufschancen_empfohlen_von_fkey";
            columns: ["empfohlen_von"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "verkaufschancen_empfohlen_von_fkey";
            columns: ["empfohlen_von"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "verkaufschancen_empfohlen_von_fkey";
            columns: ["empfohlen_von"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "verkaufschancen_empfohlen_von_fkey";
            columns: ["empfohlen_von"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "verkaufschancen_empfohlen_von_fkey";
            columns: ["empfohlen_von"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "verkaufschancen_kampagne_id_fkey";
            columns: ["kampagne_id"];
            isOneToOne: false;
            referencedRelation: "marketing_kampagnen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "verkaufschancen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "verkaufschancen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "verkaufschancen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "verkaufschancen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "verkaufschancen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "verkaufschancen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "verkaufschancen_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "verkaufschancen_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["objekt_id"];
          },
          {
            foreignKeyName: "verkaufschancen_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "objekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "verkaufschancen_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["objekt_id"];
          },
          {
            foreignKeyName: "verkaufschancen_region_id_fkey";
            columns: ["region_id"];
            isOneToOne: false;
            referencedRelation: "regionen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "verkaufschancen_standort_id_fkey";
            columns: ["standort_id"];
            isOneToOne: false;
            referencedRelation: "standorte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "verkaufschancen_tour_person_id_fkey";
            columns: ["tour_person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "verkaufschancen_tour_person_id_fkey";
            columns: ["tour_person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      wartung_angebote: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          anlage_id: string;
          ausgang_id: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          gesendet_am: string;
          id: string;
          kontakt_id: string;
          mandant: string;
          notiz: string | null;
          paket: string;
          preis_netto_rappen: number | null;
          stand: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          anlage_id: string;
          ausgang_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gesendet_am?: string;
          id?: string;
          kontakt_id: string;
          mandant?: string;
          notiz?: string | null;
          paket: string;
          preis_netto_rappen?: number | null;
          stand?: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          anlage_id?: string;
          ausgang_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          gesendet_am?: string;
          id?: string;
          kontakt_id?: string;
          mandant?: string;
          notiz?: string | null;
          paket?: string;
          preis_netto_rappen?: number | null;
          stand?: string;
        };
        Relationships: [
          {
            foreignKeyName: "wartung_angebote_anlage_id_fkey";
            columns: ["anlage_id"];
            isOneToOne: false;
            referencedRelation: "anlagen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "wartung_angebote_anlage_id_fkey";
            columns: ["anlage_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["anlage_id"];
          },
          {
            foreignKeyName: "wartung_angebote_ausgang_id_fkey";
            columns: ["ausgang_id"];
            isOneToOne: false;
            referencedRelation: "ausgang_ansicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "wartung_angebote_ausgang_id_fkey";
            columns: ["ausgang_id"];
            isOneToOne: false;
            referencedRelation: "ausgangskorb";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "wartung_angebote_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "wartung_angebote_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "wartung_angebote_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "wartung_angebote_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "wartung_angebote_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "wartung_angebote_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "wartung_angebote_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
        ];
      };
      wartungsvertraege: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          angekuendigt_am: string | null;
          anlage_id: string | null;
          anlage_kwp: number | null;
          anlage_ort: string | null;
          bestandsaufnahme: string;
          erstellt_am: string;
          erstellt_von: string | null;
          fremdanlage: boolean;
          geaendert_am: string;
          gekuendigt_am: string | null;
          gekuendigt_per: string | null;
          geloescht_am: string | null;
          ibn_jahr: number | null;
          id: string;
          kontakt_id: string;
          laufzeit_jahre: number;
          leistungen: NonNullable<Json>;
          letzte_wartung: string | null;
          mandant: string;
          naechste_wartung: string | null;
          notiz: string | null;
          nummer: string | null;
          offerte_id: string | null;
          paket: string | null;
          preis_netto_rappen: number | null;
          preis_rappen: number | null;
          projekt_id: string | null;
          rhythmus_monate: number | null;
          speicher_kwh: number | null;
          sprache: string | null;
          start_am: string | null;
          status: string;
          tarif_netto_rappen: number | null;
          termin_bis: string | null;
          termin_geplant_von: string | null;
          termin_person_id: string | null;
          termin_von: string | null;
          verlauf: NonNullable<Json>;
          verrechnet_bis: string | null;
          wechselrichter: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          angekuendigt_am?: string | null;
          anlage_id?: string | null;
          anlage_kwp?: number | null;
          anlage_ort?: string | null;
          bestandsaufnahme?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fremdanlage?: boolean;
          geaendert_am?: string;
          gekuendigt_am?: string | null;
          gekuendigt_per?: string | null;
          geloescht_am?: string | null;
          ibn_jahr?: number | null;
          id?: string;
          kontakt_id: string;
          laufzeit_jahre?: number;
          leistungen?: NonNullable<Json>;
          letzte_wartung?: string | null;
          mandant?: string;
          naechste_wartung?: string | null;
          notiz?: string | null;
          nummer?: string | null;
          offerte_id?: string | null;
          paket?: string | null;
          preis_netto_rappen?: number | null;
          preis_rappen?: number | null;
          projekt_id?: string | null;
          rhythmus_monate?: number | null;
          speicher_kwh?: number | null;
          sprache?: string | null;
          start_am?: string | null;
          status?: string;
          tarif_netto_rappen?: number | null;
          termin_bis?: string | null;
          termin_geplant_von?: string | null;
          termin_person_id?: string | null;
          termin_von?: string | null;
          verlauf?: NonNullable<Json>;
          verrechnet_bis?: string | null;
          wechselrichter?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          angekuendigt_am?: string | null;
          anlage_id?: string | null;
          anlage_kwp?: number | null;
          anlage_ort?: string | null;
          bestandsaufnahme?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          fremdanlage?: boolean;
          geaendert_am?: string;
          gekuendigt_am?: string | null;
          gekuendigt_per?: string | null;
          geloescht_am?: string | null;
          ibn_jahr?: number | null;
          id?: string;
          kontakt_id?: string;
          laufzeit_jahre?: number;
          leistungen?: NonNullable<Json>;
          letzte_wartung?: string | null;
          mandant?: string;
          naechste_wartung?: string | null;
          notiz?: string | null;
          nummer?: string | null;
          offerte_id?: string | null;
          paket?: string | null;
          preis_netto_rappen?: number | null;
          preis_rappen?: number | null;
          projekt_id?: string | null;
          rhythmus_monate?: number | null;
          speicher_kwh?: number | null;
          sprache?: string | null;
          start_am?: string | null;
          status?: string;
          tarif_netto_rappen?: number | null;
          termin_bis?: string | null;
          termin_geplant_von?: string | null;
          termin_person_id?: string | null;
          termin_von?: string | null;
          verlauf?: NonNullable<Json>;
          verrechnet_bis?: string | null;
          wechselrichter?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "wartungsvertraege_anlage_id_fkey";
            columns: ["anlage_id"];
            isOneToOne: false;
            referencedRelation: "anlagen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "wartungsvertraege_anlage_id_fkey";
            columns: ["anlage_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["anlage_id"];
          },
          {
            foreignKeyName: "wartungsvertraege_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "wartungsvertraege_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "wartungsvertraege_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "wartungsvertraege_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "wartungsvertraege_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "wartungsvertraege_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "wartungsvertraege_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "wartungsvertraege_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "wartungsvertraege_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["offerte_id"];
          },
          {
            foreignKeyName: "wartungsvertraege_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "wartungsvertraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "wartungsvertraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "wartungsvertraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "wartungsvertraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "wartungsvertraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "wartungsvertraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "wartungsvertraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "wartungsvertraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "wartungsvertraege_termin_geplant_von_fkey";
            columns: ["termin_geplant_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "wartungsvertraege_termin_geplant_von_fkey";
            columns: ["termin_geplant_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "wartungsvertraege_termin_person_id_fkey";
            columns: ["termin_person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "wartungsvertraege_termin_person_id_fkey";
            columns: ["termin_person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      website_zahlen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          anzahl: number;
          besucher: number;
          ereignis: string;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          mandant: string;
          quelle: string;
          tag: string;
          teil: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          anzahl?: number;
          besucher?: number;
          ereignis: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          quelle?: string;
          tag: string;
          teil?: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          anzahl?: number;
          besucher?: number;
          ereignis?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mandant?: string;
          quelle?: string;
          tag?: string;
          teil?: string;
        };
        Relationships: [
          {
            foreignKeyName: "website_zahlen_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
        ];
      };
      werbe_entscheide: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          budget_alt_rappen: number;
          budget_neu_rappen: number;
          entscheid: string;
          entschieden_am: string;
          entschieden_von: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          grund: string;
          id: string;
          mandant: string;
          monat: string;
          vorschlag: string | null;
          werbe_kampagne_id: string;
          zahlen: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          budget_alt_rappen: number;
          budget_neu_rappen: number;
          entscheid: string;
          entschieden_am?: string;
          entschieden_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          grund: string;
          id?: string;
          mandant?: string;
          monat: string;
          vorschlag?: string | null;
          werbe_kampagne_id: string;
          zahlen?: NonNullable<Json>;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          budget_alt_rappen?: number;
          budget_neu_rappen?: number;
          entscheid?: string;
          entschieden_am?: string;
          entschieden_von?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          grund?: string;
          id?: string;
          mandant?: string;
          monat?: string;
          vorschlag?: string | null;
          werbe_kampagne_id?: string;
          zahlen?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "werbe_entscheide_entschieden_von_fkey";
            columns: ["entschieden_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "werbe_entscheide_entschieden_von_fkey";
            columns: ["entschieden_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "werbe_entscheide_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "werbe_entscheide_werbe_kampagne_id_fkey";
            columns: ["werbe_kampagne_id"];
            isOneToOne: false;
            referencedRelation: "werbe_kampagnen";
            referencedColumns: ["id"];
          },
        ];
      };
      werbe_kampagnen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          bereich: string;
          erstellt_am: string;
          erstellt_von: string | null;
          extern_id: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          kanal: string;
          mandant: string;
          name: string;
          notiz: string | null;
          reihenfolge: number;
          saison_monate: number[];
          start_ab: string | null;
          status: string;
          tagesbudget_rappen: number;
          zielwert_rappen: number | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bereich: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          extern_id?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kanal?: string;
          mandant?: string;
          name: string;
          notiz?: string | null;
          reihenfolge?: number;
          saison_monate?: number[];
          start_ab?: string | null;
          status?: string;
          tagesbudget_rappen?: number;
          zielwert_rappen?: number | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bereich?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          extern_id?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          kanal?: string;
          mandant?: string;
          name?: string;
          notiz?: string | null;
          reihenfolge?: number;
          saison_monate?: number[];
          start_ab?: string | null;
          status?: string;
          tagesbudget_rappen?: number;
          zielwert_rappen?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "werbe_kampagnen_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
        ];
      };
      werbe_kosten: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          anzeige: string | null;
          anzeigengruppe: string | null;
          anzeigengruppe_ref: string;
          conversions: number;
          ebene: string;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          impressionen: number;
          kampagne_name: string | null;
          kampagne_ref: string;
          kanal: string;
          keyword: string | null;
          keyword_typ: string | null;
          klicks: number;
          kosten_rappen: number;
          mandant: string;
          schluessel: string;
          tag: string;
          von_hand: boolean;
          zielseite: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          anzeige?: string | null;
          anzeigengruppe?: string | null;
          anzeigengruppe_ref?: string;
          conversions?: number;
          ebene: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          impressionen?: number;
          kampagne_name?: string | null;
          kampagne_ref: string;
          kanal?: string;
          keyword?: string | null;
          keyword_typ?: string | null;
          klicks?: number;
          kosten_rappen?: number;
          mandant?: string;
          schluessel?: string;
          tag: string;
          von_hand?: boolean;
          zielseite?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          anzeige?: string | null;
          anzeigengruppe?: string | null;
          anzeigengruppe_ref?: string;
          conversions?: number;
          ebene?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          impressionen?: number;
          kampagne_name?: string | null;
          kampagne_ref?: string;
          kanal?: string;
          keyword?: string | null;
          keyword_typ?: string | null;
          klicks?: number;
          kosten_rappen?: number;
          mandant?: string;
          schluessel?: string;
          tag?: string;
          von_hand?: boolean;
          zielseite?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "werbe_kosten_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
        ];
      };
      werbemittel: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          art: string;
          bestand: number | null;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          link: string | null;
          mindestbestand: number | null;
          name: string;
          notiz: string | null;
          sprache: string | null;
          version: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          bestand?: number | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          link?: string | null;
          mindestbestand?: number | null;
          name: string;
          notiz?: string | null;
          sprache?: string | null;
          version?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          bestand?: number | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          link?: string | null;
          mindestbestand?: number | null;
          name?: string;
          notiz?: string | null;
          sprache?: string | null;
          version?: string | null;
        };
        Relationships: [];
      };
      werkvertraege: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          angaben: NonNullable<Json>;
          betrag_rappen: number | null;
          dokument_id: string | null;
          erstellt_am: string;
          erstellt_datum: string | null;
          erstellt_von: string | null;
          firma_id: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          konditionen: number[];
          kontakt_id: string;
          mandant: string;
          notiz: string | null;
          nummer: string;
          offerte_id: string | null;
          portal: Json | null;
          projekt_id: string | null;
          sprache: string;
          status: string;
          unterschrieben_am: string | null;
          unterschrift: Json | null;
          versendet_am: string | null;
          version: number;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          angaben?: NonNullable<Json>;
          betrag_rappen?: number | null;
          dokument_id?: string | null;
          erstellt_am?: string;
          erstellt_datum?: string | null;
          erstellt_von?: string | null;
          firma_id?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          konditionen?: number[];
          kontakt_id: string;
          mandant?: string;
          notiz?: string | null;
          nummer: string;
          offerte_id?: string | null;
          portal?: Json | null;
          projekt_id?: string | null;
          sprache?: string;
          status?: string;
          unterschrieben_am?: string | null;
          unterschrift?: Json | null;
          versendet_am?: string | null;
          version?: number;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          angaben?: NonNullable<Json>;
          betrag_rappen?: number | null;
          dokument_id?: string | null;
          erstellt_am?: string;
          erstellt_datum?: string | null;
          erstellt_von?: string | null;
          firma_id?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          konditionen?: number[];
          kontakt_id?: string;
          mandant?: string;
          notiz?: string | null;
          nummer?: string;
          offerte_id?: string | null;
          portal?: Json | null;
          projekt_id?: string | null;
          sprache?: string;
          status?: string;
          unterschrieben_am?: string | null;
          unterschrift?: Json | null;
          versendet_am?: string | null;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: "werkvertraege_dokument_id_fkey";
            columns: ["dokument_id"];
            isOneToOne: false;
            referencedRelation: "dokumente";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "werkvertraege_firma_id_fkey";
            columns: ["firma_id"];
            isOneToOne: false;
            referencedRelation: "firmen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "werkvertraege_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "werkvertraege_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "werkvertraege_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "werkvertraege_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "werkvertraege_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "werkvertraege_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "werkvertraege_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "werkvertraege_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "werkvertraege_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["offerte_id"];
          },
          {
            foreignKeyName: "werkvertraege_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "werkvertraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "werkvertraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "werkvertraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "werkvertraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "werkvertraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "werkvertraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "werkvertraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "werkvertraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
        ];
      };
      wetter_prognose: {
        Row: {
          datum: string;
          geholt_am: string;
          lauf: string | null;
          plz: string;
          regen_mm: number | null;
          regen_prozent: number | null;
          symbol: number | null;
          tmax: number | null;
          tmin: number | null;
          wind_kmh: number | null;
        };
        ComputedFields: never;
        Insert: {
          datum: string;
          geholt_am?: string;
          lauf?: string | null;
          plz: string;
          regen_mm?: number | null;
          regen_prozent?: number | null;
          symbol?: number | null;
          tmax?: number | null;
          tmin?: number | null;
          wind_kmh?: number | null;
        };
        Update: {
          datum?: string;
          geholt_am?: string;
          lauf?: string | null;
          plz?: string;
          regen_mm?: number | null;
          regen_prozent?: number | null;
          symbol?: number | null;
          tmax?: number | null;
          tmin?: number | null;
          wind_kmh?: number | null;
        };
        Relationships: [];
      };
      zahllaeufe: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          ausfuehren_am: string;
          erledigt_am: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          firma_id: string;
          freigegeben_am: string | null;
          freigegeben_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          konto_id: string | null;
          mandant: string;
          notiz: string | null;
          status: string;
          vorbereitet_von: string | null;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          ausfuehren_am: string;
          erledigt_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          firma_id: string;
          freigegeben_am?: string | null;
          freigegeben_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          konto_id?: string | null;
          mandant?: string;
          notiz?: string | null;
          status?: string;
          vorbereitet_von?: string | null;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          ausfuehren_am?: string;
          erledigt_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          firma_id?: string;
          freigegeben_am?: string | null;
          freigegeben_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          konto_id?: string | null;
          mandant?: string;
          notiz?: string | null;
          status?: string;
          vorbereitet_von?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "zahllaeufe_firma_id_fkey";
            columns: ["firma_id"];
            isOneToOne: false;
            referencedRelation: "firmen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "zahllaeufe_freigegeben_von_fkey";
            columns: ["freigegeben_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "zahllaeufe_freigegeben_von_fkey";
            columns: ["freigegeben_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "zahllaeufe_konto_id_fkey";
            columns: ["konto_id"];
            isOneToOne: false;
            referencedRelation: "finanz_konten";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "zahllaeufe_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "zahllaeufe_vorbereitet_von_fkey";
            columns: ["vorbereitet_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "zahllaeufe_vorbereitet_von_fkey";
            columns: ["vorbereitet_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      zahlungsplan: {
        Row: {
          abaninja_id: string | null;
          alt_daten: Json | null;
          alt_id: string | null;
          betrag_rappen: number;
          bezahlt_am: string | null;
          bezeichnung: string;
          erstellt_am: string;
          erstellt_von: string | null;
          faellig_am: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          mahnfrist: string | null;
          mahnstufe: number;
          mandant: string;
          projekt_id: string;
          rechnung_am: string | null;
          rechnung_nr: string | null;
          reihenfolge: number;
          verrechnen_ausgeloest_am: string | null;
          verrechnen_ausgeloest_von: string | null;
        };
        ComputedFields: never;
        Insert: {
          abaninja_id?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          betrag_rappen: number;
          bezahlt_am?: string | null;
          bezeichnung: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          faellig_am?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mahnfrist?: string | null;
          mahnstufe?: number;
          mandant?: string;
          projekt_id: string;
          rechnung_am?: string | null;
          rechnung_nr?: string | null;
          reihenfolge?: number;
          verrechnen_ausgeloest_am?: string | null;
          verrechnen_ausgeloest_von?: string | null;
        };
        Update: {
          abaninja_id?: string | null;
          alt_daten?: Json | null;
          alt_id?: string | null;
          betrag_rappen?: number;
          bezahlt_am?: string | null;
          bezeichnung?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          faellig_am?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          mahnfrist?: string | null;
          mahnstufe?: number;
          mandant?: string;
          projekt_id?: string;
          rechnung_am?: string | null;
          rechnung_nr?: string | null;
          reihenfolge?: number;
          verrechnen_ausgeloest_am?: string | null;
          verrechnen_ausgeloest_von?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "zahlungsplan_mandant_fkey";
            columns: ["mandant"];
            isOneToOne: false;
            referencedRelation: "mandanten";
            referencedColumns: ["schluessel"];
          },
          {
            foreignKeyName: "zahlungsplan_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "zahlungsplan_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "zahlungsplan_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "zahlungsplan_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "zahlungsplan_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "zahlungsplan_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "zahlungsplan_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "zahlungsplan_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "zahlungsplan_verrechnen_ausgeloest_von_fkey";
            columns: ["verrechnen_ausgeloest_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "zahlungsplan_verrechnen_ausgeloest_von_fkey";
            columns: ["verrechnen_ausgeloest_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      zeiten: {
        Row: {
          aenderungen: NonNullable<Json>;
          alt_daten: Json | null;
          alt_id: string | null;
          art: string;
          erinnert_am: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          exportiert_am: string | null;
          freigegeben_am: string | null;
          freigegeben_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          intern: string | null;
          nachgetragen_am: string | null;
          nachgetragen_von: string | null;
          notiz: string | null;
          pause_min: number;
          pause_seit: string | null;
          pausen: NonNullable<Json>;
          person_id: string;
          projekt_id: string | null;
          rapport_id: string | null;
          service_fall_id: string | null;
          start: string;
          stopp: string | null;
          taetigkeit: string | null;
        };
        ComputedFields: never;
        Insert: {
          aenderungen?: NonNullable<Json>;
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          erinnert_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          exportiert_am?: string | null;
          freigegeben_am?: string | null;
          freigegeben_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          intern?: string | null;
          nachgetragen_am?: string | null;
          nachgetragen_von?: string | null;
          notiz?: string | null;
          pause_min?: number;
          pause_seit?: string | null;
          pausen?: NonNullable<Json>;
          person_id: string;
          projekt_id?: string | null;
          rapport_id?: string | null;
          service_fall_id?: string | null;
          start: string;
          stopp?: string | null;
          taetigkeit?: string | null;
        };
        Update: {
          aenderungen?: NonNullable<Json>;
          alt_daten?: Json | null;
          alt_id?: string | null;
          art?: string;
          erinnert_am?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          exportiert_am?: string | null;
          freigegeben_am?: string | null;
          freigegeben_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          intern?: string | null;
          nachgetragen_am?: string | null;
          nachgetragen_von?: string | null;
          notiz?: string | null;
          pause_min?: number;
          pause_seit?: string | null;
          pausen?: NonNullable<Json>;
          person_id?: string;
          projekt_id?: string | null;
          rapport_id?: string | null;
          service_fall_id?: string | null;
          start?: string;
          stopp?: string | null;
          taetigkeit?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "zeiten_freigegeben_von_fkey";
            columns: ["freigegeben_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "zeiten_freigegeben_von_fkey";
            columns: ["freigegeben_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "zeiten_nachgetragen_von_fkey";
            columns: ["nachgetragen_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "zeiten_nachgetragen_von_fkey";
            columns: ["nachgetragen_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "zeiten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "zeiten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "zeiten_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "zeiten_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "zeiten_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "zeiten_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "zeiten_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "zeiten_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "zeiten_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "zeiten_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "zeiten_rapport_id_fkey";
            columns: ["rapport_id"];
            isOneToOne: false;
            referencedRelation: "offene_service_rapporte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "zeiten_rapport_id_fkey";
            columns: ["rapport_id"];
            isOneToOne: false;
            referencedRelation: "rapporte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "zeiten_rapport_id_fkey";
            columns: ["rapport_id"];
            isOneToOne: false;
            referencedRelation: "rapporte_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "zeiten_service_fall_id_fkey";
            columns: ["service_fall_id"];
            isOneToOne: false;
            referencedRelation: "service_faelle";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "zeiten_service_fall_id_fkey";
            columns: ["service_fall_id"];
            isOneToOne: false;
            referencedRelation: "service_termine";
            referencedColumns: ["id"];
          },
        ];
      };
      zeiten_wochen: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          bestaetigt_am: string;
          erstellt_am: string;
          erstellt_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          person_id: string;
          woche: string;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bestaetigt_am?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          person_id: string;
          woche: string;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          bestaetigt_am?: string;
          erstellt_am?: string;
          erstellt_von?: string | null;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          person_id?: string;
          woche?: string;
        };
        Relationships: [
          {
            foreignKeyName: "zeiten_wochen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "zeiten_wochen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      zeitkonten: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          ferien_uebertrag: number;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          jahr: number;
          notiz: string | null;
          person_id: string;
          saldo_uebertrag_min: number;
        };
        ComputedFields: never;
        Insert: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          ferien_uebertrag?: number;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          jahr: number;
          notiz?: string | null;
          person_id: string;
          saldo_uebertrag_min?: number;
        };
        Update: {
          alt_daten?: Json | null;
          alt_id?: string | null;
          erstellt_am?: string;
          erstellt_von?: string | null;
          ferien_uebertrag?: number;
          geaendert_am?: string;
          geloescht_am?: string | null;
          id?: string;
          jahr?: number;
          notiz?: string | null;
          person_id?: string;
          saldo_uebertrag_min?: number;
        };
        Relationships: [
          {
            foreignKeyName: "zeitkonten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "zeitkonten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      zuteilung_korrekturen: {
        Row: {
          am: string;
          datensatz: string;
          grund: string;
          id: number;
          nachher: string | null;
          rueckgaengig_am: string | null;
          spalte: string;
          tabelle: string;
          vorher: string | null;
        };
        ComputedFields: never;
        Insert: {
          am?: string;
          datensatz: string;
          grund: string;
          id?: never;
          nachher?: string | null;
          rueckgaengig_am?: string | null;
          spalte: string;
          tabelle: string;
          vorher?: string | null;
        };
        Update: {
          am?: string;
          datensatz?: string;
          grund?: string;
          id?: never;
          nachher?: string | null;
          rueckgaengig_am?: string | null;
          spalte?: string;
          tabelle?: string;
          vorher?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      abwesenheiten_alle: {
        Row: {
          art: string | null;
          bis: string | null;
          halbtag: boolean | null;
          id: string | null;
          person_id: string | null;
          quelle: string | null;
          status: string | null;
          von: string | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      adressbuch_uebersicht: {
        Row: {
          anzahl_personen: number | null;
          art: string | null;
          auftraege: number | null;
          auftraege_laufend: number | null;
          bewertung: number | null;
          email: string | null;
          erstellt_am: string | null;
          geloescht_am: string | null;
          gemeinden: number | null;
          gesuche_alt: number | null;
          gesuche_offen: number | null;
          gesuche_tage: number | null;
          gewerk: string | null;
          hauptkontakt: string | null;
          hauptkontakt_email: string | null;
          hauptkontakt_telefon: string | null;
          id: string | null;
          kundennummer: number | null;
          kundennummer_bei: string | null;
          nachweis_bis: string | null;
          name: string | null;
          ort: string | null;
          plz: string | null;
          provision_prozent: number | null;
          rollen: string[] | null;
          sprache: string | null;
          strasse: string | null;
          suchtext: string | null;
          telefon: string | null;
          telefon_ziffern: string | null;
          uid_nr: string | null;
          webseite: string | null;
          zuletzt: string | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      artikel_stamm: {
        Row: {
          archiviert_am: string | null;
          artikelnummer: string | null;
          bereich: string | null;
          bestand: number | null;
          einheit: string | null;
          ek_rappen: number | null;
          frei: number | null;
          hersteller_gruppe: string | null;
          id: string | null;
          in_preisliste: boolean | null;
          kategorie: string | null;
          lagerbestand_id: string | null;
          lagerplatz: string | null;
          lieferant: string | null;
          lieferanten: Json | null;
          mindestmenge: number | null;
          name: string | null;
          reserviert: number | null;
          vk_rappen: number | null;
          weitere_nummern: string[] | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      aufgaben_liste: {
        Row: {
          bezug_id: string | null;
          bezug_name: string | null;
          bezug_tabelle: string | null;
          erledigt_am: string | null;
          erledigt_notiz: string | null;
          erledigt_von: string | null;
          ersteller_id: string | null;
          erstellt_am: string | null;
          faellig_am: string | null;
          herkunft: string | null;
          id: string | null;
          kommentare: number | null;
          lauf_id: string | null;
          person_id: string | null;
          teilschritte: Json | null;
          text: string | null;
          titel: string | null;
          vertretung: boolean | null;
          wichtig: boolean | null;
          wiederholung: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "aufgaben_erledigt_von_fkey";
            columns: ["erledigt_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "aufgaben_erledigt_von_fkey";
            columns: ["erledigt_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "aufgaben_lauf_id_fkey";
            columns: ["lauf_id"];
            isOneToOne: false;
            referencedRelation: "automation_laeufe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "aufgaben_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "aufgaben_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      ausgang_ansicht: {
        Row: {
          absender: string | null;
          absender_person_id: string | null;
          an: string | null;
          anhaenge: Json | null;
          antwort_am: string | null;
          art: string | null;
          automatisch: boolean | null;
          betreff: string | null;
          bezug_id: string | null;
          bezug_tabelle: string | null;
          cc: string | null;
          darf_freigeben: boolean | null;
          erstellt_am: string | null;
          fehler: string | null;
          freigegeben_am: string | null;
          freigegeben_durch: string | null;
          fuer_mich: boolean | null;
          gesendet_am: string | null;
          html: string | null;
          id: string | null;
          kanal: string | null;
          ki_auftrag: Json | null;
          ki_status: string | null;
          kontakt_id: string | null;
          kunde: string | null;
          offerte_id: string | null;
          projekt_id: string | null;
          rueckgaengig_bis: string | null;
          ruecklauf_am: string | null;
          sende_ab: string | null;
          sprache: string | null;
          status: string | null;
          text: string | null;
          verkaufschance_id: string | null;
          verworfen_grund: string | null;
          verworfen_von: string | null;
          vorbereitet_von: string | null;
          zurueck_am: string | null;
          zurueck_an: string | null;
          zurueck_notiz: string | null;
          zurueck_von: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "ausgangskorb_absender_person_id_fkey";
            columns: ["absender_person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "ausgangskorb_absender_person_id_fkey";
            columns: ["absender_person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausgangskorb_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausgangskorb_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausgangskorb_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausgangskorb_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausgangskorb_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "ausgangskorb_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "ausgangskorb_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausgangskorb_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["offerte_id"];
          },
          {
            foreignKeyName: "ausgangskorb_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausgangskorb_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ausgangskorb_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausgangskorb_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ausgangskorb_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ausgangskorb_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ausgangskorb_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ausgangskorb_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausgangskorb_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ausgangskorb_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: false;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ausgangskorb_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: false;
            referencedRelation: "verkaufschancen";
            referencedColumns: ["id"];
          },
        ];
      };
      baustellen_meldungen_liste: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          art: string | null;
          erledigt_am: string | null;
          erledigt_notiz: string | null;
          erledigt_von: string | null;
          erledigt_von_name: string | null;
          erstellt_am: string | null;
          erstellt_von: string | null;
          fotos_anzahl: number | null;
          geaendert_am: string | null;
          geloescht_am: string | null;
          id: string | null;
          kunde: string | null;
          nummer: string | null;
          objekt_ort: string | null;
          person: string | null;
          person_id: string | null;
          projekt_id: string | null;
          projekt_nummer: string | null;
          rapport_id: string | null;
          rapport_nummer: string | null;
          service_fall_id: string | null;
          text: string | null;
          weiter: boolean | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "baustellen_meldungen_erledigt_von_fkey";
            columns: ["erledigt_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_erledigt_von_fkey";
            columns: ["erledigt_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_rapport_id_fkey";
            columns: ["rapport_id"];
            isOneToOne: false;
            referencedRelation: "offene_service_rapporte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_rapport_id_fkey";
            columns: ["rapport_id"];
            isOneToOne: false;
            referencedRelation: "rapporte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_rapport_id_fkey";
            columns: ["rapport_id"];
            isOneToOne: false;
            referencedRelation: "rapporte_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_service_fall_id_fkey";
            columns: ["service_fall_id"];
            isOneToOne: false;
            referencedRelation: "service_faelle";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "baustellen_meldungen_service_fall_id_fkey";
            columns: ["service_fall_id"];
            isOneToOne: false;
            referencedRelation: "service_termine";
            referencedColumns: ["id"];
          },
        ];
      };
      bestellungen_liste: {
        Row: {
          ab_am: string | null;
          ab_nummer: string | null;
          ab_termin: string | null;
          ab_total_rappen: number | null;
          baubeginn: string | null;
          bestaetigt_am: string | null;
          bestellt_am: string | null;
          bestellt_von: string | null;
          bestellt_von_name: string | null;
          bestellweg: string | null;
          email_bestellung: string | null;
          erstellt_am: string | null;
          erwartet_am: string | null;
          firma: string | null;
          firma_ort: string | null;
          firma_plz: string | null;
          firma_strasse: string | null;
          fracht_frei_ab_rappen: number | null;
          fracht_rappen: number | null;
          freigegeben_am: string | null;
          freigegeben_von: string | null;
          gefaehrdet: boolean | null;
          geliefert_am: string | null;
          id: string | null;
          kontakt_vor_ort: string | null;
          kunde: string | null;
          kundennummer_bei_lieferant: string | null;
          lagerort: string | null;
          lagerort_adresse: string | null;
          lagerort_id: string | null;
          lieferant: string | null;
          lieferant_id: string | null;
          lieferant_sprache: string | null;
          lieferhinweis: string | null;
          lieferscheine: string[] | null;
          liefertermin: string | null;
          mail_status: string | null;
          menge_geliefert: number | null;
          menge_total: number | null;
          mindestbestellwert_rappen: number | null;
          nachgefragt_am: string | null;
          notiz: string | null;
          nummer: string | null;
          objekt_ort: string | null;
          objekt_plz: string | null;
          objekt_strasse: string | null;
          positionen: number | null;
          projekt_id: string | null;
          projekt_nummer: string | null;
          projekt_titel: string | null;
          projekte: string | null;
          rechnung_geprueft_am: string | null;
          rechnung_geprueft_von: string | null;
          rechnung_kreditor_id: string | null;
          rechnung_notiz: string | null;
          rechnung_nummer: string | null;
          rechnung_rappen: number | null;
          schritt: string | null;
          status: string | null;
          storniert_grund: string | null;
          total_rappen: number | null;
          tracking: string | null;
          ueberfaellig: boolean | null;
          vorgelegt_am: string | null;
          webshop_url: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "bestellungen_bestellt_von_fkey";
            columns: ["bestellt_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "bestellungen_bestellt_von_fkey";
            columns: ["bestellt_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bestellungen_lagerort_id_fkey";
            columns: ["lagerort_id"];
            isOneToOne: false;
            referencedRelation: "lagerorte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bestellungen_lieferant_id_fkey";
            columns: ["lieferant_id"];
            isOneToOne: false;
            referencedRelation: "lieferanten";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bestellungen_lieferant_id_fkey";
            columns: ["lieferant_id"];
            isOneToOne: false;
            referencedRelation: "lieferanten_kennzahlen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bestellungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "bestellungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bestellungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "bestellungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "bestellungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "bestellungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "bestellungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bestellungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "bestellungen_rechnung_kreditor_id_fkey";
            columns: ["rechnung_kreditor_id"];
            isOneToOne: false;
            referencedRelation: "kreditor_zahlungen";
            referencedColumns: ["id"];
          },
        ];
      };
      bewertungsanfragen_liste: {
        Row: {
          einschaetzung: string | null;
          email: string | null;
          entschieden_am: string | null;
          entschieden_von: string | null;
          faellig_am: string | null;
          geprueft_am: string | null;
          grund: string | null;
          id: string | null;
          kontakt_id: string | null;
          kunde: string | null;
          ohne_ki: boolean | null;
          ort: string | null;
          projekt_id: string | null;
          projekt_nummer: string | null;
          sprache: string | null;
          status: string | null;
          verworfen_grund: string | null;
          werbesperre: boolean | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "bewertungsanfragen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: true;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: true;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: true;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: true;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: true;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: true;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: true;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bewertungsanfragen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: true;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
        ];
      };
      eingangsrechnungen_liste: {
        Row: {
          abgelegt: boolean | null;
          abgelehnt_grund: string | null;
          abgelehnt_von_name: string | null;
          abgrenzung: Json | null;
          ablage_fehler: string | null;
          ablage_jahr: number | null;
          ablage_url: string | null;
          an_abaninja: boolean | null;
          bestellung_id: string | null;
          bestellung_nummer: string | null;
          betrag_rappen: number | null;
          bezahlt_am: string | null;
          dateiname: string | null;
          datum: string | null;
          dokument_id: string | null;
          erstellt_am: string | null;
          faellig_am: string | null;
          grund: string | null;
          hochgeladen_von: string | null;
          hochgeladen_von_name: string | null;
          iban: string | null;
          ich_visiere: boolean | null;
          id: string | null;
          kunde: string | null;
          lieferant: string | null;
          mwst_rappen: number | null;
          nummer: string | null;
          offen_rappen: number | null;
          periode_bis: string | null;
          periode_von: string | null;
          projekt_id: string | null;
          projekt_nummer: string | null;
          projekt_titel: string | null;
          quelle: string | null;
          referenz: string | null;
          skonto_bis: string | null;
          skonto_prozent: number | null;
          status: string | null;
          text: string | null;
          ueberfaellig: boolean | null;
          visum_gl_am: string | null;
          visum_gl_bemerkung: string | null;
          visum_gl_noetig: boolean | null;
          visum_gl_von: string | null;
          visum_gl_von_name: string | null;
          visum_pl_am: string | null;
          visum_pl_bemerkung: string | null;
          visum_pl_person: string | null;
          visum_pl_person_id: string | null;
          visum_pl_von: string | null;
          visum_pl_von_name: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "eingangsrechnungen_bestellung_id_fkey";
            columns: ["bestellung_id"];
            isOneToOne: false;
            referencedRelation: "bestellungen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_bestellung_id_fkey";
            columns: ["bestellung_id"];
            isOneToOne: false;
            referencedRelation: "bestellungen_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_dokument_id_fkey";
            columns: ["dokument_id"];
            isOneToOne: false;
            referencedRelation: "dokumente";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_hochgeladen_von_fkey";
            columns: ["hochgeladen_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_hochgeladen_von_fkey";
            columns: ["hochgeladen_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_visum_gl_von_fkey";
            columns: ["visum_gl_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_visum_gl_von_fkey";
            columns: ["visum_gl_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_visum_pl_person_id_fkey";
            columns: ["visum_pl_person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_visum_pl_person_id_fkey";
            columns: ["visum_pl_person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_visum_pl_von_fkey";
            columns: ["visum_pl_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "eingangsrechnungen_visum_pl_von_fkey";
            columns: ["visum_pl_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      einkauf_bedarf: {
        Row: {
          artikel_id: string | null;
          artikelnummer: string | null;
          artikelnummer_lieferant: string | null;
          aus_lager: number | null;
          baubeginn: string | null;
          bestellen_bis: string | null;
          bezeichnung: string | null;
          einheit: string | null;
          ek_rappen: number | null;
          fehlt: number | null;
          kunde: string | null;
          lagerort_id: string | null;
          lieferant: string | null;
          lieferant_id: string | null;
          lieferzeit_tage: number | null;
          material_id: string | null;
          projekt_id: string | null;
          projekt_nummer: string | null;
          quelle: string | null;
          verpackungseinheit: number | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      empfehlungen_liste: {
        Row: {
          ausbezahlt_am: string | null;
          empfehler: string | null;
          empfehler_id: string | null;
          erstellt_am: string | null;
          gutschrift_am: string | null;
          gutschrift_rappen: number | null;
          id: string | null;
          lead_nummer: string | null;
          neukunde: string | null;
          projekt_id: string | null;
          projekt_nummer: string | null;
          status: string | null;
          verkaufschance_id: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "empfehlungen_empfehler_id_fkey";
            columns: ["empfehler_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "empfehlungen_empfehler_id_fkey";
            columns: ["empfehler_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "empfehlungen_empfehler_id_fkey";
            columns: ["empfehler_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "empfehlungen_empfehler_id_fkey";
            columns: ["empfehler_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "empfehlungen_empfehler_id_fkey";
            columns: ["empfehler_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "empfehlungen_empfehler_id_fkey";
            columns: ["empfehler_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "empfehlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "empfehlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "empfehlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "empfehlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "empfehlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "empfehlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "empfehlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "empfehlungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "empfehlungen_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: true;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "empfehlungen_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: true;
            referencedRelation: "verkaufschancen";
            referencedColumns: ["id"];
          },
        ];
      };
      finanz_projekt_firma: {
        Row: {
          firma_id: string | null;
          projekt_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          firma_id?: never;
          projekt_id?: string | null;
        };
        Update: {
          firma_id?: never;
          projekt_id?: string | null;
        };
        Relationships: [];
      };
      firmenkarte_abgleich: {
        Row: {
          beleg_id: string | null;
          betrag_rappen: number | null;
          datei: string | null;
          datum: string | null;
          erledigt_am: string | null;
          erledigt_grund: string | null;
          erledigt_von: string | null;
          erstellt_am: string | null;
          id: string | null;
          karte: string | null;
          nachgefordert_am: string | null;
          person: string | null;
          person_id: string | null;
          spese_datum: string | null;
          spese_id: string | null;
          spese_kategorie: string | null;
          spese_zweck: string | null;
          stand: string | null;
          text: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "firmenkarte_buchungen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "firmenkarte_buchungen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "firmenkarte_buchungen_spese_id_fkey";
            columns: ["spese_id"];
            isOneToOne: false;
            referencedRelation: "spesen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "firmenkarte_buchungen_spese_id_fkey";
            columns: ["spese_id"];
            isOneToOne: false;
            referencedRelation: "spesen_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "spesen_beleg_id_fkey";
            columns: ["beleg_id"];
            isOneToOne: false;
            referencedRelation: "dokumente";
            referencedColumns: ["id"];
          },
        ];
      };
      fristen: {
        Row: {
          art: string | null;
          bezug_id: string | null;
          bezug_tabelle: string | null;
          faellig_am: string | null;
          person_id: string | null;
          standort_id: string | null;
          titel: string | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      kontakt_zugehoerigkeiten_sicht: {
        Row: {
          bevorzugt: string | null;
          email: string | null;
          email_direkt: string | null;
          firma_art: string | null;
          firma_id: string | null;
          firma_kontaktart: string | null;
          firma_name: string | null;
          funktion: string | null;
          hauptkontakt: boolean | null;
          id: string | null;
          person_anrede: string | null;
          person_id: string | null;
          person_name: string | null;
          person_sprache: string | null;
          rechnungen: boolean | null;
          reihenfolge: number | null;
          telefon: string | null;
          telefon_direkt: string | null;
          unterschreibt: boolean | null;
          vor_ort: boolean | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "kontakt_zugehoerigkeiten_firma_id_fkey";
            columns: ["firma_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kontakt_zugehoerigkeiten_firma_id_fkey";
            columns: ["firma_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kontakt_zugehoerigkeiten_firma_id_fkey";
            columns: ["firma_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kontakt_zugehoerigkeiten_firma_id_fkey";
            columns: ["firma_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kontakt_zugehoerigkeiten_firma_id_fkey";
            columns: ["firma_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "kontakt_zugehoerigkeiten_firma_id_fkey";
            columns: ["firma_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "kontakt_zugehoerigkeiten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kontakt_zugehoerigkeiten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kontakt_zugehoerigkeiten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kontakt_zugehoerigkeiten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kontakt_zugehoerigkeiten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "kontakt_zugehoerigkeiten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
        ];
      };
      kunden_uebersicht: {
        Row: {
          anrede: string | null;
          anzahl_objekte: number | null;
          anzahl_offerten: number | null;
          anzahl_projekte: number | null;
          art: string | null;
          einwilligung: Json | null;
          email: string | null;
          erstellt_am: string | null;
          firma: string | null;
          geaendert_am: string | null;
          geloescht_am: string | null;
          id: string | null;
          kontaktart: string | null;
          kundennummer: number | null;
          letzter_kontakt: string | null;
          moegliche_dublette: boolean | null;
          nachname: string | null;
          name: string | null;
          notiz: string | null;
          objekt_id: string | null;
          ort: string | null;
          plz: string | null;
          sprache: string | null;
          stand: string | null;
          stand_bezug: string | null;
          stand_datum: string | null;
          stand_gruppe: string | null;
          stand_rang: number | null;
          stand_tabelle: string | null;
          strasse: string | null;
          suchtext: string | null;
          telefon: string | null;
          telefon_ziffern: string | null;
          vorname: string | null;
          werbesperre: boolean | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      lager_uebersicht: {
        Row: {
          artikel: string | null;
          artikel_id: string | null;
          artikelnummer: string | null;
          bereich: string | null;
          einheit: string | null;
          ekp_rappen: number | null;
          frei: number | null;
          geaendert_am: string | null;
          gemeldet_am: string | null;
          gemeldet_text: string | null;
          gemeldet_von: string | null;
          geprueft_am: string | null;
          id: string | null;
          kategorie: string | null;
          lagerort: string | null;
          lagerort_id: string | null;
          lagerplatz: string | null;
          lagerwert_rappen: number | null;
          menge: number | null;
          mindestmenge: number | null;
          notiz: string | null;
          pruefen: boolean | null;
          reserviert: number | null;
          unter_mindest: boolean | null;
          unterwegs: number | null;
          weitere_nummern: string[] | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "lagerbestand_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "artikel";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lagerbestand_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "artikel_stamm";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lagerbestand_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "preisliste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lagerbestand_lagerort_id_fkey";
            columns: ["lagerort_id"];
            isOneToOne: false;
            referencedRelation: "lagerorte";
            referencedColumns: ["id"];
          },
        ];
      };
      leistungen_liste: {
        Row: {
          bereiche: string[] | null;
          einheit: string | null;
          id: string | null;
          kosten_rappen: number | null;
          name_de: string | null;
          name_fr: string | null;
          reihenfolge: number | null;
          schluessel: string | null;
          verkauf_rappen: number | null;
        };
        ComputedFields: never;
        Insert: {
          bereiche?: string[] | null;
          einheit?: string | null;
          id?: string | null;
          kosten_rappen?: never;
          name_de?: string | null;
          name_fr?: string | null;
          reihenfolge?: number | null;
          schluessel?: string | null;
          verkauf_rappen?: number | null;
        };
        Update: {
          bereiche?: string[] | null;
          einheit?: string | null;
          id?: string | null;
          kosten_rappen?: never;
          name_de?: string | null;
          name_fr?: string | null;
          reihenfolge?: number | null;
          schluessel?: string | null;
          verkauf_rappen?: number | null;
        };
        Relationships: [];
      };
      lieferanten_kennzahlen: {
        Row: {
          artikel_mit_preis: number | null;
          bestellungen_jahr: number | null;
          einkauf_jahr_rappen: number | null;
          id: string | null;
          lieferzeit_schnitt_tage: number | null;
          offen: number | null;
          puenktlich_prozent: number | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      marketing_zielgruppe: {
        Row: {
          abmelde_schluessel: string | null;
          anlage_seit: string | null;
          anrede: string | null;
          batterie: boolean | null;
          einwilligung: Json | null;
          email: string | null;
          firma: string | null;
          gruppe: string | null;
          heizung: string | null;
          id: string | null;
          kanton: string | null;
          kundennummer: number | null;
          nachname: string | null;
          name: string | null;
          ort: string | null;
          plz: string | null;
          sprache: string | null;
          stand: string | null;
          standort: string | null;
          strasse: string | null;
          telefon: string | null;
          versandgrund: string | null;
          vorname: string | null;
          waermepumpe: boolean | null;
          wallbox: boolean | null;
          werbesperre: boolean | null;
          zuletzt_angeschrieben: string | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      materialplan: {
        Row: {
          baubeginn: string | null;
          bestellen_bis: string | null;
          deckung_prozent: number | null;
          erwartet_spaetestens: string | null;
          gefaehrdet: boolean | null;
          id: string | null;
          kunde: string | null;
          material_status: string | null;
          nummer: string | null;
          ort: string | null;
          standort_id: string | null;
          status: string | null;
          titel: string | null;
          ueberfaellig: boolean | null;
          zeilen: number | null;
          zeilen_da: number | null;
          zeilen_fehlt: number | null;
          zeilen_unterwegs: number | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "projekte_standort_id_fkey";
            columns: ["standort_id"];
            isOneToOne: false;
            referencedRelation: "standorte";
            referencedColumns: ["id"];
          },
        ];
      };
      nachtraege_liste: {
        Row: {
          abgelehnt_grund: string | null;
          alt_daten: Json | null;
          alt_id: string | null;
          beschreibung: string | null;
          bestaetigt_am: string | null;
          betrag_rappen: number | null;
          erstellt_am: string | null;
          erstellt_von: string | null;
          geaendert_am: string | null;
          geloescht_am: string | null;
          id: string | null;
          kunde: string | null;
          material: Json | null;
          nummer: string | null;
          person: string | null;
          person_id: string | null;
          projekt_id: string | null;
          projekt_nummer: string | null;
          rapport_id: string | null;
          rapport_nummer: string | null;
          status: string | null;
          stunden: number | null;
          unterschrift_kunde: Json | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "nachtraege_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "nachtraege_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "nachtraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "nachtraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "nachtraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "nachtraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "nachtraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "nachtraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "nachtraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "nachtraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "nachtraege_rapport_id_fkey";
            columns: ["rapport_id"];
            isOneToOne: false;
            referencedRelation: "offene_service_rapporte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "nachtraege_rapport_id_fkey";
            columns: ["rapport_id"];
            isOneToOne: false;
            referencedRelation: "rapporte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "nachtraege_rapport_id_fkey";
            columns: ["rapport_id"];
            isOneToOne: false;
            referencedRelation: "rapporte_liste";
            referencedColumns: ["id"];
          },
        ];
      };
      offene_service_rapporte: {
        Row: {
          abgeschlossen_am: string | null;
          art: string | null;
          datum: string | null;
          id: string | null;
          kontakt_id: string | null;
          kunde: string | null;
          nummer: string | null;
          projekt_nummer: string | null;
          service_nummer: string | null;
          service_titel: string | null;
          verrechnung: string | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      offene_tranchen: {
        Row: {
          ausgeloest_von: string | null;
          bau_status: string | null;
          betrag_rappen: number | null;
          bezeichnung: string | null;
          faellig_am: string | null;
          id: string | null;
          kontakt_id: string | null;
          kunde: string | null;
          meilenstein: Json | null;
          projekt_id: string | null;
          projekt_nummer: string | null;
          projekt_titel: string | null;
          projektleiter: string | null;
          projektleiter_id: string | null;
          verrechnen_ausgeloest_am: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "projekte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "projekte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "projekte_verantwortlich_id_fkey";
            columns: ["projektleiter_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "projekte_verantwortlich_id_fkey";
            columns: ["projektleiter_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "zahlungsplan_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "zahlungsplan_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "zahlungsplan_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "zahlungsplan_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "zahlungsplan_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "zahlungsplan_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "zahlungsplan_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "zahlungsplan_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
        ];
      };
      offerten_eingang: {
        Row: {
          betrag_rappen: number | null;
          id: string | null;
          interesse: string[] | null;
          kommentar_kunde: string | null;
          kontakt_id: string | null;
          kundennummer: number | null;
          lead_nummer: string | null;
          leistung_kwp: number | null;
          name: string | null;
          notiz_intern: string | null;
          offerte_hinweis: string | null;
          offerte_hinweis_von: string | null;
          offerte_id: string | null;
          offerte_nummer: string | null;
          offerte_rueckfrage: string | null;
          offerte_seit: string | null;
          offerte_status: string | null;
          offerte_von: string | null;
          ort: string | null;
          plz: string | null;
          richtofferte: boolean | null;
          sprache: string | null;
          standort: string | null;
          strasse: string | null;
          suchtext: string | null;
          telefon: string | null;
          termin_am: string | null;
          termin_person_name: string | null;
          tour_person_id: string | null;
          zur_offerte_am: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "verkaufschancen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "verkaufschancen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "verkaufschancen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "verkaufschancen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "verkaufschancen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "verkaufschancen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "verkaufschancen_tour_person_id_fkey";
            columns: ["tour_person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "verkaufschancen_tour_person_id_fkey";
            columns: ["tour_person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      offerten_liste: {
        Row: {
          abgelaufen: boolean | null;
          angebot_am: string | null;
          angebot_am_frueher: string[] | null;
          anzahl_module: number | null;
          anzahl_versionen: number | null;
          batterie: string | null;
          betrag_rappen: number | null;
          chance: number | null;
          chance_prozent: number | null;
          eingang_status: string | null;
          email: string | null;
          entscheid: string | null;
          entscheid_am: string | null;
          entscheid_erwartet: string | null;
          erstellt_am: string | null;
          eturnity_id: string | null;
          faellig_am: string | null;
          freigabe: Json | null;
          freigabe_grund: string | null;
          geaendert_am: string | null;
          gueltig_bis: string | null;
          id: string | null;
          im_eingang: boolean | null;
          konkurrenz: string | null;
          kontakt_id: string | null;
          kundennummer: number | null;
          leistung_kwp: number | null;
          nachfass_ergebnis: string | null;
          nachfass_schritt: number | null;
          nachfassen_am: string | null;
          name: string | null;
          nummer: string | null;
          objekt_id: string | null;
          ort: string | null;
          phase: string | null;
          plz: string | null;
          projekt_id: string | null;
          projekt_nummer: string | null;
          rabatt_prozent: number | null;
          rueckfrage: string | null;
          sprache: string | null;
          stand: string | null;
          standort: string | null;
          standort_id: string | null;
          status: string | null;
          strasse: string | null;
          suchtext: string | null;
          telefon: string | null;
          termin_am: string | null;
          titel: string | null;
          unterlagen: Json | null;
          variante: string | null;
          varianten: Json | null;
          verantwortlich_id: string | null;
          verantwortlich_name: string | null;
          verkauf_person_id: string | null;
          verkauf_person_name: string | null;
          verkaufschance_id: string | null;
          verlustgrund: string | null;
          versionen: Json | null;
          vertagt_grund: string | null;
          wechselrichter: string | null;
          werkvertrag_id: string | null;
          werkvertrag_status: string | null;
          wirtschaftlichkeit: Json | null;
          zur_offerte_am: string | null;
          zurueckgegeben: Json | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "offerten_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["objekt_id"];
          },
          {
            foreignKeyName: "offerten_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "objekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "offerten_objekt_id_fkey";
            columns: ["objekt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["objekt_id"];
          },
          {
            foreignKeyName: "offerten_standort_id_fkey";
            columns: ["standort_id"];
            isOneToOne: false;
            referencedRelation: "standorte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "offerten_verantwortlich_id_fkey";
            columns: ["verantwortlich_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "offerten_verantwortlich_id_fkey";
            columns: ["verantwortlich_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "offerten_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: false;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "offerten_verkaufschance_id_fkey";
            columns: ["verkaufschance_id"];
            isOneToOne: false;
            referencedRelation: "verkaufschancen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "verkaufschancen_tour_person_id_fkey";
            columns: ["verkauf_person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "verkaufschancen_tour_person_id_fkey";
            columns: ["verkauf_person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      personal_akten_sicht: {
        Row: {
          ahv_nr: string | null;
          austritt: string | null;
          austrittsgrund: string | null;
          befristet_bis: string | null;
          bewilligung: string | null;
          bewilligung_bis: string | null;
          eintritt: string | null;
          ferientage: number | null;
          funktion: string | null;
          geaendert_am: string | null;
          geburtsdatum: string | null;
          hosengroesse: string | null;
          iban: string | null;
          id: string | null;
          kleidergroesse: string | null;
          kuendigungsfrist_monate: number | null;
          mail_privat: string | null;
          naechstes_gespraech: string | null;
          nationalitaet: string | null;
          notfall_beziehung: string | null;
          notfall_name: string | null;
          notfall_telefon: string | null;
          notiz: string | null;
          ort: string | null;
          pensum: number | null;
          person_id: string | null;
          plz: string | null;
          probezeit_bis: string | null;
          schuhgroesse: string | null;
          strasse: string | null;
          telefon_privat: string | null;
          vertrag_unterschrieben_am: string | null;
          vertragsart: string | null;
          vorgesetzt_id: string | null;
          wochenstunden: number | null;
          zivilstand: string | null;
        };
        ComputedFields: never;
        Insert: {
          ahv_nr?: string | null;
          austritt?: string | null;
          austrittsgrund?: string | null;
          befristet_bis?: string | null;
          bewilligung?: string | null;
          bewilligung_bis?: string | null;
          eintritt?: string | null;
          ferientage?: number | null;
          funktion?: string | null;
          geaendert_am?: string | null;
          geburtsdatum?: string | null;
          hosengroesse?: string | null;
          iban?: string | null;
          id?: string | null;
          kleidergroesse?: string | null;
          kuendigungsfrist_monate?: number | null;
          mail_privat?: string | null;
          naechstes_gespraech?: string | null;
          nationalitaet?: string | null;
          notfall_beziehung?: string | null;
          notfall_name?: string | null;
          notfall_telefon?: string | null;
          notiz?: never;
          ort?: string | null;
          pensum?: number | null;
          person_id?: string | null;
          plz?: string | null;
          probezeit_bis?: string | null;
          schuhgroesse?: string | null;
          strasse?: string | null;
          telefon_privat?: string | null;
          vertrag_unterschrieben_am?: string | null;
          vertragsart?: string | null;
          vorgesetzt_id?: string | null;
          wochenstunden?: number | null;
          zivilstand?: string | null;
        };
        Update: {
          ahv_nr?: string | null;
          austritt?: string | null;
          austrittsgrund?: string | null;
          befristet_bis?: string | null;
          bewilligung?: string | null;
          bewilligung_bis?: string | null;
          eintritt?: string | null;
          ferientage?: number | null;
          funktion?: string | null;
          geaendert_am?: string | null;
          geburtsdatum?: string | null;
          hosengroesse?: string | null;
          iban?: string | null;
          id?: string | null;
          kleidergroesse?: string | null;
          kuendigungsfrist_monate?: number | null;
          mail_privat?: string | null;
          naechstes_gespraech?: string | null;
          nationalitaet?: string | null;
          notfall_beziehung?: string | null;
          notfall_name?: string | null;
          notfall_telefon?: string | null;
          notiz?: never;
          ort?: string | null;
          pensum?: number | null;
          person_id?: string | null;
          plz?: string | null;
          probezeit_bis?: string | null;
          schuhgroesse?: string | null;
          strasse?: string | null;
          telefon_privat?: string | null;
          vertrag_unterschrieben_am?: string | null;
          vertragsart?: string | null;
          vorgesetzt_id?: string | null;
          wochenstunden?: number | null;
          zivilstand?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "personal_akten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "personal_akten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "personal_akten_vorgesetzt_id_fkey";
            columns: ["vorgesetzt_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "personal_akten_vorgesetzt_id_fkey";
            columns: ["vorgesetzt_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      preisliste: {
        Row: {
          archiv_grund: string | null;
          archiviert_am: string | null;
          archiviert_von: string | null;
          artikelnummer: string | null;
          datenblaetter: Json | null;
          einheit: string | null;
          ek_rappen: number | null;
          ek_stand: string | null;
          garantie_jahre: number | null;
          geaendert_am: string | null;
          gewicht_kg: number | null;
          hersteller_gruppe: string | null;
          id: string | null;
          kategorie: string | null;
          lager_frei: number | null;
          lager_reserviert: number | null;
          lager_unterwegs: number | null;
          leistung_w: number | null;
          lieferant: string | null;
          lieferanten_anzahl: number | null;
          marge: number | null;
          masse: string | null;
          masse_art: string | null;
          nachfolger_id: string | null;
          name: string | null;
          rabatt: number | null;
          skonto: number | null;
          suchtext: string | null;
          vk_rappen: number | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "artikel_nachfolger_id_fkey";
            columns: ["nachfolger_id"];
            isOneToOne: false;
            referencedRelation: "artikel";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "artikel_nachfolger_id_fkey";
            columns: ["nachfolger_id"];
            isOneToOne: false;
            referencedRelation: "artikel_stamm";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "artikel_nachfolger_id_fkey";
            columns: ["nachfolger_id"];
            isOneToOne: false;
            referencedRelation: "preisliste";
            referencedColumns: ["id"];
          },
        ];
      };
      projekt_fahrplan: {
        Row: {
          ablauf_schritt_id: string | null;
          auto: string | null;
          automatisch: boolean | null;
          bald: boolean | null;
          bewilligung: boolean | null;
          eigene_frist: string | null;
          eingereicht_am: string | null;
          elektriker: boolean | null;
          erledigt_am: string | null;
          frist: string | null;
          gespeichert: string | null;
          hinweis_de: string | null;
          hinweis_fr: string | null;
          name_de: string | null;
          name_fr: string | null;
          notiz: string | null;
          pflicht: boolean | null;
          phase: string | null;
          projekt_id: string | null;
          reihenfolge: number | null;
          schluessel: string | null;
          stand: string | null;
          ueberfaellig: boolean | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      projekt_material_stand: {
        Row: {
          artikel_id: string | null;
          artikelnummer: string | null;
          bezeichnung: string | null;
          direkt_geliefert: number | null;
          einheit: string | null;
          entnommen: number | null;
          fehlt: number | null;
          frei_im_lager: number | null;
          id: string | null;
          kategorie: string | null;
          menge: number | null;
          notiz: string | null;
          projekt_id: string | null;
          quelle: string | null;
          reihenfolge: number | null;
          reserviert: number | null;
          unterwegs: number | null;
          vorhanden: number | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "projekt_material_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "artikel";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekt_material_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "artikel_stamm";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekt_material_artikel_id_fkey";
            columns: ["artikel_id"];
            isOneToOne: false;
            referencedRelation: "preisliste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekt_material_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "projekt_material_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekt_material_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "projekt_material_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "projekt_material_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "projekt_material_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "projekt_material_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projekt_material_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
        ];
      };
      projekt_signale: {
        Row: {
          letzte_aktivitaet: string | null;
          letzte_lieferung: string | null;
          maengel_offen: number | null;
          material_fehlt: number | null;
          material_positionen: number | null;
          nachtraege_offen: number | null;
          naechster_einsatz: string | null;
          offen_faellig_am: string | null;
          offen_rappen: number | null;
          projekt_id: string | null;
          tranchen_faellig_rappen: number | null;
          verantwortlich_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          letzte_aktivitaet?: never;
          letzte_lieferung?: never;
          maengel_offen?: never;
          material_fehlt?: never;
          material_positionen?: never;
          nachtraege_offen?: never;
          naechster_einsatz?: never;
          offen_faellig_am?: never;
          offen_rappen?: never;
          projekt_id?: string | null;
          tranchen_faellig_rappen?: never;
          verantwortlich_id?: string | null;
        };
        Update: {
          letzte_aktivitaet?: never;
          letzte_lieferung?: never;
          maengel_offen?: never;
          material_fehlt?: never;
          material_positionen?: never;
          nachtraege_offen?: never;
          naechster_einsatz?: never;
          offen_faellig_am?: never;
          offen_rappen?: never;
          projekt_id?: string | null;
          tranchen_faellig_rappen?: never;
          verantwortlich_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "projekte_verantwortlich_id_fkey";
            columns: ["verantwortlich_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "projekte_verantwortlich_id_fkey";
            columns: ["verantwortlich_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      projekt_stand: {
        Row: {
          bewilligungen_offen: number | null;
          bewilligungen_spaet: number | null;
          checkliste_erledigt: number | null;
          checkliste_gesamt: number | null;
          erledigt: number | null;
          gesamt: number | null;
          naechster: Json | null;
          phasen: Json | null;
          projekt_id: string | null;
          spaet: boolean | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      rapporte_liste: {
        Row: {
          abgeschlossen_am: string | null;
          ablauf: string | null;
          alt_daten: Json | null;
          alt_id: string | null;
          arbeiten: string | null;
          art: string | null;
          datum: string | null;
          einsatz_id: string | null;
          erstellt_am: string | null;
          erstellt_von: string | null;
          fotos: string[] | null;
          fotos_anzahl: number | null;
          fotos_werbung: boolean | null;
          geaendert_am: string | null;
          geloescht_am: string | null;
          id: string | null;
          kunde: string | null;
          material: Json | null;
          montage_fertig: boolean | null;
          nachtraege_anzahl: number | null;
          notiz_intern: string | null;
          nummer: string | null;
          objekt_ort: string | null;
          objekt_plz: string | null;
          objekt_strasse: string | null;
          person: string | null;
          person_id: string | null;
          projekt_bau_status: string | null;
          projekt_id: string | null;
          projekt_nummer: string | null;
          pruefpunkte: Json | null;
          rueckfrage: string | null;
          rueckfrage_am: string | null;
          schritte: Json | null;
          seriennummern: Json | null;
          service_fall_id: string | null;
          service_nummer: string | null;
          sicherheit: Json | null;
          stunden: number | null;
          team: string[] | null;
          unterschrift_kunde: Json | null;
          verrechnung: string | null;
          visiert_am: string | null;
          visiert_von: string | null;
          visiert_von_name: string | null;
          vorbehalte: Json | null;
          wartungsvertrag_id: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "rapporte_einsatz_id_fkey";
            columns: ["einsatz_id"];
            isOneToOne: false;
            referencedRelation: "einsaetze";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rapporte_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "rapporte_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rapporte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "rapporte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rapporte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "rapporte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "rapporte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "rapporte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "rapporte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rapporte_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "rapporte_service_fall_id_fkey";
            columns: ["service_fall_id"];
            isOneToOne: false;
            referencedRelation: "service_faelle";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rapporte_service_fall_id_fkey";
            columns: ["service_fall_id"];
            isOneToOne: false;
            referencedRelation: "service_termine";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rapporte_visiert_von_fkey";
            columns: ["visiert_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "rapporte_visiert_von_fkey";
            columns: ["visiert_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rapporte_wartungsvertrag_id_fkey";
            columns: ["wartungsvertrag_id"];
            isOneToOne: false;
            referencedRelation: "wartungsvertraege";
            referencedColumns: ["id"];
          },
        ];
      };
      rechnungen_liste: {
        Row: {
          abaninja_abgeglichen_am: string | null;
          abaninja_status: string | null;
          abaninja_uuid: string | null;
          art: string | null;
          ausgebucht_art: string | null;
          ausgebucht_grund: string | null;
          ausgebucht_rappen: number | null;
          bezahlt_am: string | null;
          bezahlt_rappen: number | null;
          datum: string | null;
          erinnert_am: string | null;
          erstellt_am: string | null;
          faellig_am: string | null;
          firma: string | null;
          firma_id: string | null;
          gemahnt_am: string | null;
          id: string | null;
          inkl_mwst: boolean | null;
          kontakt_id: string | null;
          kunde: string | null;
          kunden_referenz: string | null;
          kundennummer: number | null;
          mahnfrist: string | null;
          mahnsperre_bis: string | null;
          mahnsperre_grund: string | null;
          mahnstufe: number | null;
          mwst_rappen: number | null;
          netto_rappen: number | null;
          nummer: string | null;
          offen_rappen: number | null;
          projekt_id: string | null;
          projekt_nummer: string | null;
          projekt_titel: string | null;
          projektleiter: string | null;
          projektleiter_id: string | null;
          rapport_id: string | null;
          rechnung_an: Json | null;
          sprache: string | null;
          status: string | null;
          tage_ueberfaellig: number | null;
          titel: string | null;
          total_rappen: number | null;
          ueberfaellig: boolean | null;
          versandweg: string | null;
          versendet: boolean | null;
          wartungsvertrag_id: string | null;
          zahlungsplan_id: string | null;
          zusage_bis: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "projekte_verantwortlich_id_fkey";
            columns: ["projektleiter_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "projekte_verantwortlich_id_fkey";
            columns: ["projektleiter_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_firma_id_fkey";
            columns: ["firma_id"];
            isOneToOne: false;
            referencedRelation: "firmen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "rechnungen_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "rechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "rechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "rechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "rechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "rechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "rechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "rechnungen_rapport_id_fkey";
            columns: ["rapport_id"];
            isOneToOne: false;
            referencedRelation: "offene_service_rapporte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_rapport_id_fkey";
            columns: ["rapport_id"];
            isOneToOne: false;
            referencedRelation: "rapporte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_rapport_id_fkey";
            columns: ["rapport_id"];
            isOneToOne: false;
            referencedRelation: "rapporte_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_wartungsvertrag_id_fkey";
            columns: ["wartungsvertrag_id"];
            isOneToOne: false;
            referencedRelation: "wartungsvertraege";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_zahlungsplan_id_fkey";
            columns: ["zahlungsplan_id"];
            isOneToOne: false;
            referencedRelation: "offene_tranchen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rechnungen_zahlungsplan_id_fkey";
            columns: ["zahlungsplan_id"];
            isOneToOne: false;
            referencedRelation: "zahlungsplan";
            referencedColumns: ["id"];
          },
        ];
      };
      ressourcen_belegung: {
        Row: {
          art: string | null;
          bis: string | null;
          einsatz_id: string | null;
          fahrzeug_id: string | null;
          geraet_id: string | null;
          person_id: string | null;
          projekt: string | null;
          projekt_id: string | null;
          quelle: string | null;
          reservierung_id: string | null;
          von: string | null;
          zweck: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "ressourcen_reservierungen_einsatz_id_fkey";
            columns: ["einsatz_id"];
            isOneToOne: false;
            referencedRelation: "einsaetze";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ressourcen_reservierungen_fahrzeug_id_fkey";
            columns: ["fahrzeug_id"];
            isOneToOne: false;
            referencedRelation: "fahrzeuge";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ressourcen_reservierungen_geraet_id_fkey";
            columns: ["geraet_id"];
            isOneToOne: false;
            referencedRelation: "geraete";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ressourcen_reservierungen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "ressourcen_reservierungen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ressourcen_reservierungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ressourcen_reservierungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ressourcen_reservierungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ressourcen_reservierungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ressourcen_reservierungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ressourcen_reservierungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "ressourcen_reservierungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ressourcen_reservierungen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
        ];
      };
      service_termine: {
        Row: {
          auswirkung: string | null;
          datum: string | null;
          dauer_minuten: number | null;
          ende_am: string | null;
          garantie: boolean | null;
          id: string | null;
          kunde: string | null;
          nummer: string | null;
          ort: string | null;
          personen: string[] | null;
          plz: string | null;
          prioritaet: string | null;
          status: string | null;
          termin_am: string | null;
          titel: string | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      spesen_auszahlungen_liste: {
        Row: {
          anzahl: number | null;
          art: string | null;
          datum: string | null;
          erstellt_am: string | null;
          id: string | null;
          notiz: string | null;
          personen: number | null;
          titel: string | null;
          total_rappen: number | null;
        };
        ComputedFields: never;
        Insert: {
          anzahl?: number | null;
          art?: string | null;
          datum?: string | null;
          erstellt_am?: string | null;
          id?: string | null;
          notiz?: string | null;
          personen?: number | null;
          titel?: string | null;
          total_rappen?: number | null;
        };
        Update: {
          anzahl?: number | null;
          art?: string | null;
          datum?: string | null;
          erstellt_am?: string | null;
          id?: string | null;
          notiz?: string | null;
          personen?: number | null;
          titel?: string | null;
          total_rappen?: number | null;
        };
        Relationships: [];
      };
      spesen_liste: {
        Row: {
          abgelehnt_grund: string | null;
          art: string | null;
          ausbezahlt_am: string | null;
          ausbezahlt_mit: string | null;
          ausbezahlt_von: string | null;
          auszahlung_id: string | null;
          beleg_id: string | null;
          beleg_name: string | null;
          beleg_typ: string | null;
          betrag_rappen: number | null;
          bezahlt_mit: string | null;
          datum: string | null;
          erstellt_am: string | null;
          geprueft_am: string | null;
          geprueft_von: string | null;
          hinweise: string[] | null;
          id: string | null;
          kategorie: string | null;
          km: number | null;
          km_satz_rappen: number | null;
          konto: string | null;
          kuerzel: string | null;
          mwst_rappen: number | null;
          mwst_satz: number | null;
          notiz: string | null;
          person: string | null;
          person_id: string | null;
          personen: number | null;
          projekt_id: string | null;
          projekt_nummer: string | null;
          projekt_titel: string | null;
          rueckfrage: string | null;
          rueckfrage_am: string | null;
          status: string | null;
          storniert_am: string | null;
          storniert_grund: string | null;
          storniert_von: string | null;
          strecke: string | null;
          verlauf: Json | null;
          waehrung: string | null;
          zweck: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "spesen_auszahlung_fk";
            columns: ["auszahlung_id"];
            isOneToOne: false;
            referencedRelation: "spesen_auszahlungen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "spesen_auszahlung_fk";
            columns: ["auszahlung_id"];
            isOneToOne: false;
            referencedRelation: "spesen_auszahlungen_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "spesen_beleg_id_fkey";
            columns: ["beleg_id"];
            isOneToOne: false;
            referencedRelation: "dokumente";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "spesen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "spesen_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "spesen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "spesen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "spesen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "spesen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "spesen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "spesen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "spesen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "spesen_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
        ];
      };
      verkauf_geschaefte: {
        Row: {
          angebot_am: string | null;
          art: string | null;
          baubeginn: string | null;
          breite: number | null;
          dach: Json | null;
          eingang_am: string | null;
          eingang_zeit: string | null;
          email: string | null;
          entscheid: string | null;
          entscheid_am: string | null;
          erreichbarkeit: string | null;
          erstkontakt_am: string | null;
          geaendert_am: string | null;
          gebaeudeart: string | null;
          gruppe: string | null;
          herkunft: Json | null;
          hoehe: number | null;
          id: string | null;
          interesse: string[] | null;
          kanton: string | null;
          kommentar_kunde: string | null;
          kontakt_id: string | null;
          kundennummer: number | null;
          kwp: number | null;
          laenge: number | null;
          lage_genau: boolean | null;
          lead_nummer: string | null;
          letzter_kontakt: string | null;
          nachfassen_am: string | null;
          name: string | null;
          objekt_id: string | null;
          offerte_id: string | null;
          offerte_nummer: string | null;
          offerte_stand: string | null;
          offerte_status: string | null;
          ort: string | null;
          person_id: string | null;
          plz: string | null;
          projekt_id: string | null;
          projekt_nummer: string | null;
          projekt_status: string | null;
          quelle: string | null;
          region_id: string | null;
          sprache: string | null;
          stand: string | null;
          stand_datum: string | null;
          stand_rang: number | null;
          standort: string | null;
          strasse: string | null;
          stufe: string | null;
          suchtext: string | null;
          telefon: string | null;
          telefon_ziffern: string | null;
          termin_am: string | null;
          termin_dauer_min: number | null;
          termin_person_id: string | null;
          uebernommen: boolean | null;
          verbrauch_kwh: number | null;
          verkaufschance_id: string | null;
          verlustgrund: string | null;
          vertagt_grund: string | null;
          werbesperre: boolean | null;
          wert_rappen: number | null;
          wiedervorlage_am: string | null;
          wiedervorlage_grund: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "verkaufschancen_tour_person_id_fkey";
            columns: ["termin_person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "verkaufschancen_tour_person_id_fkey";
            columns: ["termin_person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
        ];
      };
      wartung_ohne_vertrag: {
        Row: {
          angebot_am: string | null;
          angebot_paket: string | null;
          angebot_stand: string | null;
          anlage_id: string | null;
          email: string | null;
          garantie_bis: string | null;
          ibn_am: string | null;
          kontakt_id: string | null;
          kunde: string | null;
          leistung_kwp: number | null;
          ort: string | null;
          paket: string | null;
          plz: string | null;
          projekt_id: string | null;
          projekt_nummer: string | null;
          sprache: string | null;
          tarif_rappen: number | null;
          telefon: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "objekte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "objekte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "objekte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "objekte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "objekte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "objekte_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
        ];
      };
      werkvertraege_liste: {
        Row: {
          angaben: Json | null;
          angebot_am: string | null;
          anrede: string | null;
          anzahl_module: number | null;
          anzahlung: Json | null;
          batterie: string | null;
          baubeginn: string | null;
          betrag_rappen: number | null;
          email: string | null;
          erstellt_datum: string | null;
          firma_email: string | null;
          firma_id: string | null;
          firma_mwst_nr: string | null;
          firma_name: string | null;
          firma_ort: string | null;
          firma_plz: string | null;
          firma_strasse: string | null;
          firma_telefon: string | null;
          geaendert_am: string | null;
          id: string | null;
          kontakt_firma: string | null;
          kontakt_id: string | null;
          kontakt_ort: string | null;
          kontakt_plz: string | null;
          kontakt_strasse: string | null;
          kundennummer: number | null;
          leistung_kwp: number | null;
          nachname: string | null;
          name: string | null;
          notiz: string | null;
          nummer: string | null;
          objekt_ort: string | null;
          objekt_plz: string | null;
          objekt_strasse: string | null;
          offerte_id: string | null;
          offerte_nummer: string | null;
          offerte_rappen: number | null;
          projekt_id: string | null;
          projekt_nummer: string | null;
          sprache: string | null;
          standort: string | null;
          status: string | null;
          suchtext: string | null;
          telefon: string | null;
          titel: string | null;
          unterschrieben_am: string | null;
          versendet_am: string | null;
          version: number | null;
          vorname: string | null;
          wechselrichter: string | null;
          zahlungskonditionen: string | null;
          zahlungsplan: Json | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "werkvertraege_firma_id_fkey";
            columns: ["firma_id"];
            isOneToOne: false;
            referencedRelation: "firmen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "werkvertraege_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "adressbuch_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "werkvertraege_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kontakte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "werkvertraege_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "kunden_uebersicht";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "werkvertraege_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "marketing_zielgruppe";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "werkvertraege_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "werkvertraege_kontakt_id_fkey";
            columns: ["kontakt_id"];
            isOneToOne: false;
            referencedRelation: "verkauf_geschaefte";
            referencedColumns: ["kontakt_id"];
          },
          {
            foreignKeyName: "werkvertraege_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "werkvertraege_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten_eingang";
            referencedColumns: ["offerte_id"];
          },
          {
            foreignKeyName: "werkvertraege_offerte_id_fkey";
            columns: ["offerte_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "werkvertraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "werkvertraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "werkvertraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "werkvertraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "werkvertraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "werkvertraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "werkvertraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "werkvertraege_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
        ];
      };
      zeiten_liste: {
        Row: {
          alt_daten: Json | null;
          alt_id: string | null;
          art: string | null;
          erinnert_am: string | null;
          erstellt_am: string | null;
          erstellt_von: string | null;
          exportiert_am: string | null;
          freigegeben_am: string | null;
          freigegeben_von: string | null;
          geaendert_am: string | null;
          geloescht_am: string | null;
          id: string | null;
          intern: string | null;
          intern_de: string | null;
          intern_fr: string | null;
          notiz: string | null;
          pause_min: number | null;
          person: string | null;
          person_id: string | null;
          person_kuerzel: string | null;
          projekt_id: string | null;
          projekt_nummer: string | null;
          rapport_id: string | null;
          rapport_nummer: string | null;
          service_fall_id: string | null;
          service_nummer: string | null;
          start: string | null;
          stopp: string | null;
          stunden: number | null;
          taetigkeit: string | null;
          tag: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "zeiten_freigegeben_von_fkey";
            columns: ["freigegeben_von"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "zeiten_freigegeben_von_fkey";
            columns: ["freigegeben_von"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "zeiten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "aufgaben_liste";
            referencedColumns: ["ersteller_id"];
          },
          {
            foreignKeyName: "zeiten_person_id_fkey";
            columns: ["person_id"];
            isOneToOne: false;
            referencedRelation: "personen";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "zeiten_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "finanz_projekt_firma";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "zeiten_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "materialplan";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "zeiten_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "offerten_liste";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "zeiten_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_fahrplan";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "zeiten_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_signale";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "zeiten_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekt_stand";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "zeiten_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "projekte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "zeiten_projekt_id_fkey";
            columns: ["projekt_id"];
            isOneToOne: false;
            referencedRelation: "wartung_ohne_vertrag";
            referencedColumns: ["projekt_id"];
          },
          {
            foreignKeyName: "zeiten_rapport_id_fkey";
            columns: ["rapport_id"];
            isOneToOne: false;
            referencedRelation: "offene_service_rapporte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "zeiten_rapport_id_fkey";
            columns: ["rapport_id"];
            isOneToOne: false;
            referencedRelation: "rapporte";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "zeiten_rapport_id_fkey";
            columns: ["rapport_id"];
            isOneToOne: false;
            referencedRelation: "rapporte_liste";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "zeiten_service_fall_id_fkey";
            columns: ["service_fall_id"];
            isOneToOne: false;
            referencedRelation: "service_faelle";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "zeiten_service_fall_id_fkey";
            columns: ["service_fall_id"];
            isOneToOne: false;
            referencedRelation: "service_termine";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      abaninja_abgleich_anwenden: { Args: { p: Json }; Returns: Json };
      ablage_dateien_offen: {
        Args: { p_limit?: number };
        Returns: {
          ablage_pfad: string;
          id: string;
          name: string;
          ordner: string;
          speicher_pfad: string;
        }[];
      };
      ablage_ergebnis: {
        Args: {
          p_fehler?: string;
          p_id: string;
          p_item?: string;
          p_ok: boolean;
          p_pfad?: string;
          p_stand?: string;
          p_url?: string;
        };
        Returns: undefined;
      };
      ablage_offen: {
        Args: { p_limit?: number };
        Returns: {
          id: string;
          item_id: string;
          jahr_auftrag: number;
          jahr_offerte: number;
          kunde: string;
          nummer: string;
          ort: string;
          pfad: string;
          soll: string;
          stand: string;
          standort: string;
          titel: string;
          url: string;
        }[];
      };
      abwesenheit_entscheiden: {
        Args: { p_bewilligt: boolean; p_grund?: string; p_id: string };
        Returns: undefined;
      };
      abwesenheit_speichern: { Args: { p: Json }; Returns: string };
      abwesenheit_zurueckziehen: { Args: { p_id: string }; Returns: undefined };
      aendere_mein_konto: {
        Args: {
          p_darstellung?: string;
          p_profil: Json;
          p_sprache?: string;
          p_standort_id?: string;
        };
        Returns: undefined;
      };
      anfrage_uebernehmen: { Args: { p: Json }; Returns: Json };
      anfrage_uebersprungen: { Args: { p_kennung: string; p_quelle: string }; Returns: undefined };
      anlage_akte: { Args: { p_id: string }; Returns: Json };
      anmelde_sprache: { Args: { p_email: string; p_sprache: string }; Returns: undefined };
      anschreiben_ablehnen: { Args: { p_grund: string; p_id: string }; Returns: undefined };
      anschreiben_aendern: {
        Args: { p_betreff: string; p_id: string; p_text: string };
        Returns: undefined;
      };
      anschreiben_antwort: { Args: { p_art: string; p_id: string }; Returns: undefined };
      anschreiben_bewilligen: { Args: { p_ids: string[] }; Returns: number };
      anschreiben_entwerfen: { Args: { p_art?: string; p_kontakt: string }; Returns: string };
      anschreiben_senden: { Args: { p_ids: string[] }; Returns: number };
      anschreiben_volltext: { Args: { p_id: string }; Returns: string };
      artikel_archivieren: {
        Args: { p_artikel: string; p_grund: string; p_nachfolger?: string };
        Returns: undefined;
      };
      artikel_code_merken: { Args: { p_artikel: string; p_code: string }; Returns: undefined };
      artikel_eturnity_merken: {
        Args: { p_artikel: string; p_bezeichnung: string };
        Returns: undefined;
      };
      artikel_preis_setzen: { Args: { p: Json; p_artikel: string }; Returns: undefined };
      artikel_preise_mehrfach: {
        Args: { p_ids: string[]; p_marge?: number; p_skonto?: number; p_standard?: boolean };
        Returns: number;
      };
      artikel_verwendung: { Args: { p_artikel: string }; Returns: Json };
      artikel_zusammenfuehren: {
        Args: { p_behalten: string; p_doppelt?: boolean; p_weg: string };
        Returns: number;
      };
      aufgabe_erledigen: { Args: { p_id: string; p_notiz?: string }; Returns: undefined };
      aufgaben_melden: { Args: { p_jetzt?: string }; Returns: number };
      aufgaben_team: {
        Args: Record<PropertyKey, never>;
        Returns: {
          abwesend: boolean;
          erledigt_7: number;
          heute: number;
          kurzzeichen: string;
          name: string;
          offen: number;
          person_id: string;
          ueberfaellig: number;
        }[];
      };
      auftraege_uebernehmen: {
        Args: { p_fertig?: boolean; p_offerten: string[] };
        Returns: number;
      };
      auftrag_erstellen: { Args: { p: Json; p_offerte: string }; Returns: string };
      ausgang_absender_ich: { Args: { p_id: string }; Returns: undefined };
      ausgang_aendern: { Args: { p: Json; p_id: string }; Returns: undefined };
      ausgang_als_gesendet: { Args: { p_id: string }; Returns: undefined };
      ausgang_anlegen: { Args: { p: Json }; Returns: string };
      ausgang_ergebnis: {
        Args: { p_extern_id: string; p_id: string; p_meldung: string; p_ok: boolean };
        Returns: undefined;
      };
      ausgang_erinnern: { Args: Record<PropertyKey, never>; Returns: number };
      ausgang_freigeben: {
        Args: { p_ids: string[]; p_sende_ab?: string; p_warten_s?: number };
        Returns: number;
      };
      ausgang_holen: {
        Args: { p_limit?: number };
        Returns: {
          absender_person_id: string | null;
          alt_daten: Json | null;
          alt_id: string | null;
          an: string;
          anhaenge: NonNullable<Json>;
          art: string;
          automatisch: boolean;
          betreff: string | null;
          bezug_id: string | null;
          bezug_tabelle: string | null;
          cc: string | null;
          erinnert_am: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          extern_id: string | null;
          fehler: string | null;
          freigegeben_am: string | null;
          freigegeben_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          gesendet_am: string | null;
          html: string | null;
          id: string;
          kanal: string;
          ki_auftrag: Json | null;
          ki_status: string | null;
          kontakt_id: string | null;
          mandant: string;
          offerte_id: string | null;
          projekt_id: string | null;
          rueckgaengig_bis: string | null;
          ruecklauf_am: string | null;
          schluessel: string | null;
          sende_ab: string | null;
          sprache: string;
          status: string;
          text: string | null;
          verkaufschance_id: string | null;
          versuche: number;
          verworfen_grund: string | null;
          verworfen_von: string | null;
          zurueck_am: string | null;
          zurueck_an: string | null;
          zurueck_notiz: string | null;
          zurueck_von: string | null;
        }[];
        SetofOptions: {
          from: "*";
          to: "ausgangskorb";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      ausgang_kontext: { Args: { p_id: string }; Returns: Json };
      ausgang_planen: { Args: { p_ids: string[]; p_sende_ab: string }; Returns: number };
      ausgang_pruefen: { Args: { p_id: string }; Returns: Json };
      ausgang_ruecklauf: { Args: { p_id: string; p_zurueck?: boolean }; Returns: undefined };
      ausgang_verwerfen: { Args: { p_grund: string; p_id: string }; Returns: undefined };
      ausgang_zurueck: { Args: { p_an?: string; p_id: string; p_notiz: string }; Returns: string };
      ausgang_zurueckholen: { Args: { p_ids: string[] }; Returns: number };
      ausschreibung_einlesen: { Args: { p: Json }; Returns: Json };
      ausschreibung_entscheiden: {
        Args: { p_angaben?: Json; p_entscheid: string; p_id: string };
        Returns: string;
      };
      ausschreibung_erfassen: { Args: { p: Json }; Returns: string };
      ausschreibung_gng: { Args: { p_id: string }; Returns: Json };
      ausschreibung_mitbewerber: {
        Args: Record<PropertyKey, never>;
        Returns: {
          abstand_prozent: number;
          anbieter: string;
          erster: number;
          kantone: string;
          orte: string;
          rappen_pro_kwp: number;
          submissionen: number;
          zuletzt: string;
        }[];
      };
      ausschreibungen_auswertung: { Args: { p_bis: string; p_von: string }; Returns: Json };
      ausschreibungen_entscheiden: {
        Args: { p_angaben?: Json; p_entscheid: string; p_ids: string[] };
        Returns: number;
      };
      ausschreibungen_pruefen: { Args: Record<PropertyKey, never>; Returns: Json };
      ausschreibungen_tagesbericht: { Args: Record<PropertyKey, never>; Returns: Json };
      ausschreibungen_trichter: {
        Args: { p_bis: string; p_von: string };
        Returns: {
          antwort: number;
          bearbeitet: number;
          erfolg: number;
          gefunden: number;
          kanton: string;
          quelle: string;
          relevant: number;
        }[];
      };
      aussendienst_heim: {
        Args: Record<PropertyKey, never>;
        Returns: {
          ort: string;
          person_id: string;
          plz: string;
          strasse: string;
        }[];
      };
      ausweis_anforderung_speichern: {
        Args: { p: Json; p_schluessel: string };
        Returns: undefined;
      };
      automation_aenderungen: {
        Args: { p_id: string };
        Returns: {
          aktion: string;
          felder: string[];
          person: string;
          zeitpunkt: string;
        }[];
      };
      automation_geplant: {
        Args: { p_id?: string; p_tabelle?: string };
        Returns: {
          art: string;
          automation_id: string;
          bezug_id: string;
          darf: boolean;
          grund: string;
          lauf_id: string;
          modus: string;
          nach_aussen: boolean;
          name_de: string;
          name_fr: string;
          schritt: number;
          schritte: number;
          stand: string;
          tabelle: string;
          text_de: string;
          text_fr: string;
          titel: string;
          weiter_am: string;
        }[];
      };
      automation_katalog: { Args: Record<PropertyKey, never>; Returns: Json };
      automation_katalog_ausbau: { Args: Record<PropertyKey, never>; Returns: Json };
      automation_kennzahlen: {
        Args: Record<PropertyKey, never>;
        Returns: {
          automation_id: string;
          laeufe: number;
          mit_fehler: number;
          wartend: number;
          zuletzt_am: string;
        }[];
      };
      automation_lauf_abbrechen: { Args: { p_lauf: string }; Returns: boolean };
      automation_lauf_fortsetzen: { Args: { p_lauf: string }; Returns: undefined };
      automation_lauf_jetzt: { Args: { p_lauf: string }; Returns: undefined };
      automation_lauf_stoppen: { Args: { p_grund: string; p_lauf: string }; Returns: undefined };
      automation_lauf_verschieben: { Args: { p_lauf: string; p_tage: number }; Returns: string };
      automation_probe_datensaetze: {
        Args: { p_tabelle: string };
        Returns: {
          id: string;
          titel: string;
        }[];
      };
      automation_probelauf: { Args: { p: Json; p_id: string; p_tabelle: string }; Returns: Json };
      automation_schritt_wiederholen: {
        Args: { p_lauf: string; p_schritt: number };
        Returns: undefined;
      };
      automation_server_ergebnis: {
        Args: {
          p_ergebnis: string;
          p_lauf: string;
          p_meldung: string;
          p_schritt: number;
          p_werte?: Json;
          p_ziel?: string;
        };
        Returns: undefined;
      };
      automation_server_offen: { Args: { p_limit?: number }; Returns: Json };
      automation_uebersicht: { Args: Record<PropertyKey, never>; Returns: Json };
      automation_warum: { Args: { p_lauf: string }; Returns: Json };
      automationen_abarbeiten: { Args: { p_limit?: number }; Returns: Json };
      baustelle_akte: { Args: { p_projekt: string }; Returns: Json };
      baustelle_auswertung: { Args: { p_bis: string; p_von: string }; Returns: Json };
      baustelle_soll_setzen: { Args: { p_projekt: string; p_stunden: number }; Returns: undefined };
      baustellen_heute: { Args: { p_tag?: string }; Returns: Json };
      baustellen_infos: { Args: { p_einsaetze: string[] }; Returns: Json };
      baustellen_liste: { Args: { p_tage?: number }; Returns: Json };
      baustellen_mappe: { Args: { p_projekt: string }; Returns: Json };
      benachrichtigung_ausblenden: { Args: { p_id: string }; Returns: undefined };
      benachrichtigungen_gelesen: { Args: { p_ids?: string[] }; Returns: number };
      bestellliste: {
        Args: { p_alle?: boolean };
        Returns: {
          artikel_id: string;
          artikelnummer: string;
          bestellt_am: string;
          bestellt_von: string;
          bezeichnung: string;
          eingetroffen_am: string;
          eingetroffen_von: string;
          einheit: string;
          erstellt_am: string;
          id: string;
          kunde: string;
          menge: number;
          nummer: string;
          offerte_id: string;
          projekt_id: string;
          quelle: string;
        }[];
      };
      bestellliste_erstellen: { Args: { p_offerte?: string; p_projekt?: string }; Returns: number };
      bestellliste_nachbestellen: {
        Args: { p_artikel: string; p_menge?: number };
        Returns: undefined;
      };
      bestellliste_setzen: {
        Args: { p_bestellt?: boolean; p_eingetroffen?: boolean; p_id: string; p_menge?: number };
        Returns: undefined;
      };
      bestellung_ab_erfassen: { Args: { p: Json; p_id: string }; Returns: number };
      bestellung_bestellt: { Args: { p_datum?: string; p_id: string }; Returns: undefined };
      bestellung_freigeben: { Args: { p_id: string }; Returns: undefined };
      bestellung_mails: {
        Args: { p_id: string };
        Returns: {
          betreff: string;
          eingang_am: string;
          hat_anhang: boolean;
          id: string;
          von_email: string;
          von_name: string;
          vorschau: string;
        }[];
      };
      bestellung_rechnung: { Args: { p: Json; p_id: string }; Returns: undefined };
      bestellung_rechnungen: {
        Args: { p_id: string };
        Returns: {
          betrag_rappen: number;
          erwartet_rappen: number;
          id: string;
          rechnung_am: string;
          rechnung_nr: string;
          status: string;
          text: string;
        }[];
      };
      bestellung_stornieren: { Args: { p_grund: string; p_id: string }; Returns: undefined };
      bestellung_vorlegen: { Args: { p_id: string }; Returns: undefined };
      bestellung_zuruecknehmen: { Args: { p_id: string }; Returns: undefined };
      bestellungen_zusammenfassen: {
        Args: { p_lagerort: string; p_lieferant: string };
        Returns: string;
      };
      bestellvorschlag: { Args: { p_projekt: string }; Returns: Json };
      betrieb_stand: { Args: Record<PropertyKey, never>; Returns: Json };
      bewertung_einschaetzen: { Args: { p: Json; p_id: string }; Returns: undefined };
      bewertung_senden: { Args: { p_id: string }; Returns: string };
      bewertung_verwerfen: { Args: { p_grund?: string; p_id: string }; Returns: undefined };
      bewertungen_offen: {
        Args: { p_limit?: number };
        Returns: {
          id: string;
          kontext: Json;
          sprache: string;
        }[];
      };
      darf_abwesenheit_erfassen: { Args: { p_person: string }; Returns: boolean };
      dienste_pruefen: { Args: { p_extern?: Json }; Returns: number };
      dienste_zustand: { Args: Record<PropertyKey, never>; Returns: Json };
      dossier_kontakt_speichern: { Args: { p: Json }; Returns: string };
      eingang_ablage_ergebnis: {
        Args: {
          p_fehler: string;
          p_id: string;
          p_item: string;
          p_jahr: number;
          p_name: string;
          p_ok: boolean;
          p_url: string;
        };
        Returns: undefined;
      };
      eingang_ablage_offen: {
        Args: { p_limit: number };
        Returns: {
          dateiname: string;
          id: string;
          item_id: string;
          jahr: number;
          speicher_pfad: string;
        }[];
      };
      eingang_bezahlt: { Args: { p_datum: string; p_id: string }; Returns: undefined };
      eingang_hochladen: { Args: { p: Json; p_id: string }; Returns: string };
      eingang_speichern: { Args: { p: Json; p_id: string }; Returns: string };
      eingang_vergleich: { Args: { p_id: string }; Returns: Json };
      eingang_visieren: {
        Args: { p_bemerkung: string; p_id: string; p_ok: boolean };
        Returns: string;
      };
      einkauf_darf_freigeben: { Args: { p_total_rappen: number }; Returns: boolean };
      einkauf_melden: { Args: Record<PropertyKey, never>; Returns: number };
      einsatz_verschieben: {
        Args: { p_id: string; p_tage: number; p_von_person?: string; p_zu_person?: string };
        Returns: undefined;
      };
      empfehlung_ausbezahlt: { Args: { p_id: string }; Returns: undefined };
      empfehlungs_code: { Args: { p_kontakt: string }; Returns: string };
      eturnity_zuordnen: { Args: { p_eingang: string; p_offerte: string }; Returns: undefined };
      finanzen_erinnern: { Args: Record<PropertyKey, never>; Returns: number };
      firma_fuer_beleg: { Args: { p_firma: string }; Returns: Json };
      firmen_nachweis_speichern: { Args: { p: Json }; Returns: string };
      firmenkarte_einlesen: { Args: { p_datei?: string; p_zeilen: Json }; Returns: Json };
      firmenkarte_erledigen: { Args: { p_buchung: string; p_grund: string }; Returns: undefined };
      firmenkarte_nachfordern: { Args: { p_ids: string[] }; Returns: number };
      firmenkarte_person_setzen: { Args: { p_buchung: string; p_person: string }; Returns: number };
      firmenkarte_verbinden: { Args: { p_buchung: string; p_spese: string }; Returns: undefined };
      foto_titel_setzen: { Args: { p_dokument: string; p_titel: boolean }; Returns: undefined };
      foto_werbung_setzen: {
        Args: { p_erlaubt: boolean; p_grund?: string; p_rapport: string };
        Returns: undefined;
      };
      fristen_melden: { Args: { p_heute?: string }; Returns: number };
      fuhrpark_km_erinnern: { Args: { p_heute?: string }; Returns: number };
      fuhrpark_kosten: { Args: { p_jahr: number }; Returns: Json };
      gesundheit: { Args: Record<PropertyKey, never>; Returns: Json };
      grossprojekt_akte_setzen: { Args: { p: Json; p_id: string }; Returns: undefined };
      grossprojekt_an_verkauf: { Args: { p_id: string }; Returns: string };
      grossprojekt_anreichern: {
        Args: { p: Json; p_id: string; p_meldung: string };
        Returns: undefined;
      };
      grossprojekt_aus_suche: { Args: { p: Json; p_meldung?: string }; Returns: string };
      grossprojekt_entscheiden: {
        Args: { p_angaben?: Json; p_entscheid: string; p_id: string };
        Returns: string;
      };
      grossprojekt_in_vorrat: { Args: { p: Json; p_meldung?: string }; Returns: boolean };
      grossprojekt_pv_offen: { Args: { p_limit?: number }; Returns: Json };
      grossprojekt_pv_setzen: { Args: { p: Json; p_id: string }; Returns: undefined };
      grossprojekt_recherche_anfordern: { Args: { p_id: string }; Returns: undefined };
      grossprojekt_recherche_offen: { Args: { p_limit?: number }; Returns: Json };
      grossprojekt_recherche_speichern: {
        Args: { p_ergebnis: Json; p_fehler?: string; p_id: string };
        Returns: undefined;
      };
      grossprojekt_recherche_uebernehmen: {
        Args: { p_ansprechperson: Json; p_bauherr: string; p_bauherr_art: string; p_id: string };
        Returns: undefined;
      };
      grossprojekt_recherche_zurueck: { Args: { p_id: string }; Returns: undefined };
      grossprojekt_schritte_als_aufgaben: {
        Args: { p_id: string; p_schritte: Json };
        Returns: number;
      };
      grossprojekt_speichern: { Args: { p: Json }; Returns: string };
      grossprojekt_stufe_setzen: {
        Args: { p_angaben?: Json; p_id: string; p_stufe: string };
        Returns: undefined;
      };
      grossprojekt_suche_kachel_fertig: {
        Args: { p_gebaeude: number; p_kachel: string; p_kandidaten: number; p_treffer: number };
        Returns: undefined;
      };
      grossprojekt_suche_naechste: { Args: { p_anzahl?: number }; Returns: Json };
      grossprojekt_suche_stand: { Args: Record<PropertyKey, never>; Returns: Json };
      grossprojekt_verantwortlich_setzen: {
        Args: { p_id: string; p_person: string };
        Returns: undefined;
      };
      grossprojekt_vermerken: {
        Args: { p_art: string; p_id: string; p_text: string };
        Returns: undefined;
      };
      grossprojekt_vorrat_freigeben: { Args: Record<PropertyKey, never>; Returns: number };
      grossprojekte_melden: { Args: Record<PropertyKey, never>; Returns: Json };
      handbuch_bereich_setzen: { Args: { p_bereich: string; p_id: string }; Returns: undefined };
      handbuch_entfernen: { Args: { p_id: string }; Returns: undefined };
      handbuch_pruefen: { Args: Record<PropertyKey, never>; Returns: number };
      handbuch_speichern: {
        Args: {
          p_art: string;
          p_beschreibung_de: string;
          p_beschreibung_fr: string;
          p_datei_de_id: string;
          p_datei_fr_id: string;
          p_datum: string;
          p_dauer_s?: number;
          p_id: string;
          p_reihenfolge?: number;
          p_sprache?: string;
          p_titel_de: string;
          p_titel_fr: string;
          p_version: string;
          p_vorschaubild_id?: string;
        };
        Returns: string;
      };
      helpdesk_abschliessen: {
        Args: { p_antwort: string; p_ergebnis: string; p_id: string; p_version: string };
        Returns: Json;
      };
      helpdesk_einschaetzen: { Args: { p: Json; p_id: string; p_link: string }; Returns: Json };
      helpdesk_einstellen: { Args: { p_personen: string[]; p_sms: boolean }; Returns: undefined };
      helpdesk_offen: { Args: Record<PropertyKey, never>; Returns: Json };
      helpdesk_stand: { Args: Record<PropertyKey, never>; Returns: Json };
      heute_fuer_mich: { Args: Record<PropertyKey, never>; Returns: Json };
      import_von_hand_geaendert: {
        Args: { p_alt_ids: string[]; p_tabelle: string };
        Returns: {
          alt_id: string;
          zuletzt: string;
        }[];
      };
      integration_geprueft: {
        Args: { p_dienst: string; p_meldung: string; p_ok: boolean };
        Returns: undefined;
      };
      inventur_buchen: { Args: { p: Json; p_lagerort: string; p_notiz?: string }; Returns: number };
      k2_liste_uebernehmen: { Args: { p_offerte: string; p_positionen: Json }; Returns: number };
      kalender_abgleichen: {
        Args: { p_bis: string; p_eintraege: Json; p_person: string; p_von: string };
        Returns: number;
      };
      kalender_ersetzen: {
        Args: { p_eintraege: Json; p_person: string; p_quelle: string };
        Returns: number;
      };
      kalkulation_freigabe_anfragen: {
        Args: { p_kalk: string; p_notiz?: string };
        Returns: undefined;
      };
      kalkulation_freigabe_pruefen: { Args: { p_kalk: string }; Returns: Json };
      kalkulation_freigeben: {
        Args: { p_grund?: string; p_kalk: string; p_ok: boolean };
        Returns: undefined;
      };
      kalkulation_in_offerte: { Args: { p_kalk: string }; Returns: undefined };
      kampagnen_zahlen: {
        Args: Record<PropertyKey, never>;
        Returns: {
          auftraege: number;
          auftragswert_rappen: number;
          erreicht: number;
          geklickt: number;
          geoeffnet: number;
          kampagne_id: string;
          kosten_rappen: number;
          leads: number;
          offerten: number;
        }[];
      };
      kennzahlen_betrieb: { Args: { p_bis: string; p_von: string }; Returns: Json };
      kennzahlen_einstellungen_setzen: { Args: { p_wert: Json }; Returns: Json };
      kennzahlen_fakten: {
        Args: { p_bis: string; p_von: string };
        Returns: {
          art: string;
          betrag_rappen: number;
          datum: string;
          id: string;
          name: string;
          nummer: string;
          ort: string;
          person_id: string;
          quelle: string;
          schluessel: string;
          stand: string;
          standort: string;
          tage: number;
        }[];
      };
      kennzahlen_monatsbericht_melden: { Args: Record<PropertyKey, never>; Returns: number };
      kennzahlen_quellen_kosten: {
        Args: { p_quelle: string; p_rappen: number };
        Returns: undefined;
      };
      kennzahlen_ziele_setzen: { Args: { p_person: string; p_ziele: Json }; Returns: undefined };
      kennzahlen_zusatz: {
        Args: { p_bis: string; p_von: string };
        Returns: {
          art: string;
          betrag_rappen: number;
          datum: string;
          id: string;
          kwp: number;
          name: string;
          nummer: string;
          ort: string;
          person_id: string;
          schluessel: string;
          standort: string;
          tage: number;
          zusatz: string;
        }[];
      };
      ki_briefing_daten: { Args: Record<PropertyKey, never>; Returns: Json };
      ki_budget: { Args: { p_person: string }; Returns: Json };
      ki_entwuerfe_offen: { Args: { p_limit?: number }; Returns: Json };
      ki_entwurf_einsetzen: {
        Args: {
          p_betreff: string;
          p_id: string;
          p_meldung?: string;
          p_ok: boolean;
          p_text: string;
          p_vorher: string;
        };
        Returns: string;
      };
      ki_kontext: { Args: { p_id: string; p_tabelle: string }; Returns: Json };
      ki_kosten: { Args: { p_bis: string; p_von: string }; Returns: Json };
      ki_lead_statistik: { Args: { p_lead: string }; Returns: Json };
      ki_mein_budget: { Args: Record<PropertyKey, never>; Returns: Json };
      ki_zuordnung: {
        Args: {
          p_email: string;
          p_nachname: string;
          p_plz: string;
          p_telefon: string;
          p_vorname: string;
        };
        Returns: Json;
      };
      kontakt_export: { Args: { p_kontakt: string }; Returns: Json };
      kontakt_zusammenfuehren: { Args: { p_behalten: string; p_weg: string }; Returns: number };
      kontaktsperre_anlegen: {
        Args: { p_art: string; p_bis?: string; p_grund: string; p_wert: string };
        Returns: string;
      };
      kontaktsperre_aufheben: { Args: { p_id: string }; Returns: undefined };
      kontoauszug_einlesen: {
        Args: { p_buchungen: Json; p_konto: string; p_stand_am: string; p_stand_rappen: number };
        Returns: Json;
      };
      kreditor_pruefung: {
        Args: { p_id: string; p_notiz?: string; p_schritt: string };
        Returns: undefined;
      };
      kunde_mandant_setzen: { Args: { p_kontakt: string; p_mandant: string }; Returns: Json };
      kunden_zeitachse: {
        Args: { p_kontakt: string };
        Returns: {
          art: string;
          bezug_id: string;
          bezug_tabelle: string;
          daten: Json;
          text: string;
          wer: string;
          zeitpunkt: string;
        }[];
      };
      kundenstand: {
        Args: { p_kontakt: string };
        Returns: {
          bezug_id: string;
          bezug_tabelle: string;
          stand: string;
          stand_datum: string;
        }[];
      };
      kurs_besucht: { Args: { p_id: string; p_personen?: string[] }; Returns: number };
      kurs_entscheiden: {
        Args: { p_bewilligt: boolean; p_grund?: string; p_id: string };
        Returns: undefined;
      };
      kurs_speichern: { Args: { p: Json; p_id: string }; Returns: string };
      lager_bestand_melden: {
        Args: { p_artikel: string; p_menge: number; p_notiz: string };
        Returns: undefined;
      };
      lager_bestand_pruefen: { Args: { p_artikel: string; p_gezaehlt: number }; Returns: Json };
      lager_buchen: { Args: { p: Json }; Returns: undefined };
      lager_import: { Args: { p: Json; p_lagerort: string; p_probe?: boolean }; Returns: Json };
      lager_meldung_erledigt: { Args: { p_artikel: string }; Returns: undefined };
      lager_nachbestellen: { Args: { p_lagerort: string }; Returns: Json };
      lager_pruefen_offen: { Args: { p_artikel: string[] }; Returns: string[] };
      lagerplatz_setzen: {
        Args: { p_artikel: string; p_lagerort: string; p_platz: string };
        Returns: undefined;
      };
      lead_anlegen: { Args: { p: Json }; Returns: string };
      lead_aus_website: { Args: { p: Json }; Returns: Json };
      lead_dach_speichern: {
        Args: { p: Json; p_meldung: string; p_objekt: string };
        Returns: undefined;
      };
      lead_herkunft_setzen: { Args: { p_code: string; p_id: string }; Returns: undefined };
      lead_kontakt_erfassen: {
        Args: {
          p_angaben?: Json;
          p_art: string;
          p_ergebnis?: string;
          p_richtung?: string;
          p_text?: string;
          p_verkaufschance: string;
        };
        Returns: string;
      };
      lead_monatsbericht: {
        Args: { p_monat: string };
        Returns: {
          erhalten: number;
          gruende: Json;
          in_bearbeitung: number;
          kein_interesse: number;
          leads: Json;
          offeriert: number;
          quelle: string;
          termin: number;
        }[];
      };
      leads_dach_offen: {
        Args: { p_limit?: number };
        Returns: {
          id: string;
          ort: string;
          plz: string;
          strasse: string;
        }[];
      };
      leads_erstkontakt_melden: { Args: Record<PropertyKey, never>; Returns: number };
      mahnlauf_vorschlag: {
        Args: Record<PropertyKey, never>;
        Returns: {
          aktion: string;
          email: string;
          faellig_am: string;
          grund: string;
          kontakt_id: string;
          kunde: string;
          mahnsperre_grund: string;
          mahnstufe: number;
          nummer: string;
          offen_rappen: number;
          projekt_nummer: string;
          rechnung_id: string;
          sprache: string;
          stufe: number;
          tage: number;
          total_rappen: number;
          versandweg: string;
          zusage_bis: string;
        }[];
      };
      mahnung_darf_freigeben: { Args: Record<PropertyKey, never>; Returns: boolean };
      mails_vermerken: { Args: { p_mails: Json; p_person: string }; Returns: number };
      mandant_wechseln: { Args: { p_mandant: string }; Returns: string };
      mandat_verschieben: {
        Args: { p_id: string; p_mandant: string; p_probe?: boolean; p_tabelle: string };
        Returns: Json;
      };
      marge_uebersicht: {
        Args: Record<PropertyKey, never>;
        Returns: {
          arbeit_rappen: number;
          bezahlt_rappen: number;
          firma_id: string;
          kosten_rappen: number;
          kunde: string;
          material_rappen: number;
          nummer: string;
          produkt: string;
          projekt_id: string;
          schlussrechnung: boolean;
          soll_einkauf_rappen: number;
          soll_verkauf_rappen: number;
          status: string;
          titel: string;
          umsatz_rappen: number;
          unterzeichnet_am: string;
          verrechnet_rappen: number;
        }[];
      };
      marketing_abmelden: { Args: { p_schluessel: string }; Returns: string };
      marketing_aufgabe_loeschen: { Args: { p_id: string }; Returns: undefined };
      marketing_aufgabe_speichern: {
        Args: {
          p_erledigt: boolean;
          p_id: string;
          p_jahr: number;
          p_monat: number;
          p_notiz: string;
          p_text: string;
          p_wer_id: string;
        };
        Returns: string;
      };
      marketing_budget: {
        Args: { p_jahr: number };
        Returns: {
          budget_rappen: number;
          kanal: string;
          kosten_rappen: number;
        }[];
      };
      marketing_einwilligung: {
        Args: { p_datum: string; p_kontakt: string; p_quelle: string };
        Returns: undefined;
      };
      marketing_kanal_stand: {
        Args: { p_jahr: number; p_kanal: string; p_stand: string };
        Returns: undefined;
      };
      marketing_kosten_offen: {
        Args: Record<PropertyKey, never>;
        Returns: {
          abaninja_uuid: string | null;
          alt_daten: Json | null;
          alt_id: string | null;
          bestellung_id: string | null;
          betrag_rappen: number | null;
          bezahlt_am: string | null;
          erstellt_am: string;
          erstellt_von: string | null;
          faellig_am: string | null;
          firma: string;
          firma_id: string | null;
          fixkosten_id: string | null;
          freigabe_am: string | null;
          freigabe_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          geplant_am: string | null;
          geprueft: boolean;
          iban: string | null;
          id: string;
          kampagne_id: string | null;
          kategorie: string | null;
          lieferant_id: string | null;
          mandant: string;
          marketing_kanal: string | null;
          monat: string | null;
          notiz: string | null;
          offen_rappen: number | null;
          prioritaet: string | null;
          projekt_id: string | null;
          pruefung: string | null;
          quelle: string | null;
          rechnung_am: string | null;
          rechnung_nr: string | null;
          referenz: string | null;
          skonto_bis: string | null;
          skonto_prozent: number | null;
          skonto_rappen: number | null;
          status: string;
          text: string | null;
          zahllauf_id: string | null;
        }[];
        SetofOptions: {
          from: "*";
          to: "kreditor_zahlungen";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      marketing_kosten_setzen: {
        Args: { p_jahr: number; p_monat: number; p_posten: string; p_rappen: number };
        Returns: undefined;
      };
      marketing_kosten_zuordnen: {
        Args: { p_id: string; p_kampagne: string; p_kanal: string };
        Returns: undefined;
      };
      marketing_quellen: {
        Args: { p_jahr: number };
        Returns: {
          auftraege: number;
          auftragswert_rappen: number;
          kosten_rappen: number;
          leads: number;
          quelle: string;
        }[];
      };
      marketing_senden: { Args: { p: Json }; Returns: Json };
      marketing_sperre: {
        Args: { p_grund?: string; p_kontakt: string; p_sperre: boolean };
        Returns: undefined;
      };
      marketing_vermerken: {
        Args: { p_art: string; p_betreff: string; p_details?: Json; p_kontakte: string[] };
        Returns: string;
      };
      marketing_zaehlen: {
        Args: { p_art: string; p_ausgang: string; p_url?: string };
        Returns: boolean;
      };
      marketingplan_einspielen: { Args: { p_daten: Json }; Returns: number };
      marketingplan_kosten: {
        Args: { p_jahr: number };
        Returns: {
          kanal: string;
          monat: number;
          rappen: number;
        }[];
      };
      marketingplan_zahlen: {
        Args: { p_jahr: number };
        Returns: {
          anfragen: number;
          auftraege: number;
          auftragswert_rappen: number;
          code: string;
          kontakt_minuten: number;
          kontakt_n: number;
          monat: number;
          offerten: number;
          termin_n: number;
          termin_tage: number;
          termine: number;
        }[];
      };
      mediathek_fotos: {
        Args: Record<PropertyKey, never>;
        Returns: {
          batterie: boolean;
          datum: string;
          erlaubt: boolean;
          id: string;
          leistung_kwp: number;
          name: string;
          ort: string;
          projekt_nummer: string;
          rapport_id: string;
          sharepoint_url: string;
          speicher_pfad: string;
          titel: boolean;
        }[];
      };
      mein_tag: { Args: { p_bis: string; p_person?: string; p_von: string }; Returns: Json };
      mein_team_heute: { Args: Record<PropertyKey, never>; Returns: Json };
      meine_anmeldung: { Args: Record<PropertyKey, never>; Returns: Json };
      meine_mandate: { Args: Record<PropertyKey, never>; Returns: Json };
      meine_microsoft_verbindung: { Args: Record<PropertyKey, never>; Returns: Json };
      meine_mitarbeitenden: { Args: Record<PropertyKey, never>; Returns: string[] };
      meldung_erfassen: { Args: { p: Json }; Returns: string };
      meldung_erledigen: {
        Args: { p_id: string; p_notiz?: string; p_wieder?: boolean };
        Returns: undefined;
      };
      messe_geloescht: { Args: { p_kennung: string; p_sids: string[] }; Returns: number };
      messe_lead_erfassen: { Args: { p: Json }; Returns: string };
      metricool_einstellen: { Args: { p_mandant: string; p_wert: Json }; Returns: undefined };
      microsoft_verbindungen: {
        Args: Record<PropertyKey, never>;
        Returns: {
          fehler: string;
          genutzt_am: string;
          konto: string;
          name: string;
          person_id: string;
          verbunden: boolean;
          verbunden_am: string;
        }[];
      };
      moegliche_dubletten: {
        Args: { p_email: string; p_name: string; p_ohne?: string; p_telefon: string };
        Returns: {
          grund: string;
          id: string;
          kundennummer: number;
          name: string;
          ort: string;
        }[];
      };
      monatsabschluss_stand: { Args: { p_monat: string }; Returns: Json };
      ms_verbindung_genutzt: {
        Args: { p_fehler: string; p_person: string; p_token: string };
        Returns: undefined;
      };
      ms_verbindung_lesen: {
        Args: { p_person: string };
        Returns: {
          konto: string;
          token: string;
        }[];
      };
      ms_verbindung_speichern: {
        Args: { p_bereiche: string; p_konto: string; p_person: string; p_token: string };
        Returns: undefined;
      };
      ms_verbundene: {
        Args: Record<PropertyKey, never>;
        Returns: {
          email: string;
          konto: string;
          person_id: string;
        }[];
      };
      ms_zustand_anlegen: {
        Args: { p_person: string; p_pruefwert: string; p_sprache: string; p_zustand: string };
        Returns: undefined;
      };
      ms_zustand_einloesen: {
        Args: { p_zustand: string };
        Returns: {
          email: string;
          person_id: string;
          pruefwert: string;
          sprache: string;
        }[];
      };
      mwst_satz: { Args: Record<PropertyKey, never>; Returns: number };
      mwst_schaetzung: {
        Args: { p_bis: string; p_von: string };
        Returns: {
          bezahlt_am: string;
          bis: string;
          faellig_am: string;
          firma_id: string;
          periode: string;
          umsatz_rappen: number;
          umsatzsteuer_rappen: number;
          verbindlich: boolean;
          von: string;
          vorsteuer_rappen: number;
          zahllast_rappen: number;
        }[];
      };
      nachkalkulation: { Args: { p_projekt: string }; Returns: Json };
      nachtrag_speichern: { Args: { p: Json }; Returns: string };
      nachtrag_status: {
        Args: { p_grund?: string; p_id: string; p_status: string };
        Returns: undefined;
      };
      nachweise_melden: { Args: Record<PropertyKey, never>; Returns: number };
      netzbetreiber_fuer: {
        Args: { p_gemeinde?: string; p_plz: string };
        Returns: {
          elcom_id: string;
          gemeinde: string;
          kontakt_id: string;
          netzbetreiber: string;
        }[];
      };
      netzbetreiber_stand: { Args: Record<PropertyKey, never>; Returns: Json };
      netzbetreiber_verzeichnis_speichern: {
        Args: { p_jahr: number; p_zeilen: Json };
        Returns: number;
      };
      netzbetreiber_zuordnen: { Args: Record<PropertyKey, never>; Returns: Json };
      newsletter_empfaenger_fuer: {
        Args: { p_newsletter: string };
        Returns: {
          abmelde_schluessel: string;
          anrede: string;
          email: string;
          empfaenger_id: string;
          erhalten: boolean;
          firma: string;
          kontakt_id: string;
          nachname: string;
          name: string;
          sprache: string;
          versandgrund: string;
          vorname: string;
        }[];
      };
      objekt_heizung_setzen: { Args: { p_heizung: string; p_id: string }; Returns: undefined };
      objekte_heizung_offen: {
        Args: { p_limit?: number };
        Returns: {
          gemeinde: string;
          id: string;
          plz: string;
          strasse: string;
        }[];
      };
      offerte_angaben_setzen: { Args: { p: Json; p_offerte: string }; Returns: undefined };
      offerte_anlegen: { Args: { p: Json }; Returns: string };
      offerte_entscheiden: {
        Args: { p_angaben?: Json; p_offerte: string; p_ziel: string };
        Returns: string;
      };
      offerte_freigeben: { Args: { p_notiz?: string; p_offerte: string }; Returns: undefined };
      offerte_greiferzettel: {
        Args: { p_offerte: string };
        Returns: {
          artikel: string;
          artikel_id: string;
          artikelnummer: string;
          bestand: number;
          bezeichnung: string;
          einheit: string;
          entnommen: number;
          frei: number;
          gemeldet: boolean;
          gruppe: string;
          lagerort_id: string;
          lagerplatz: string;
          menge: number;
          nr: number;
          reserviert: number;
          sicher: boolean;
          zu_bestellen: number;
        }[];
      };
      offerte_nachfassen: {
        Args: { p?: Json; p_ergebnis: string; p_offerte: string };
        Returns: string;
      };
      offerte_portal_wahl: { Args: { p_offerte: string }; Returns: Json };
      offerte_portal_wahl_setzen: { Args: { p_offerte: string; p_regeln: Json }; Returns: Json };
      offerte_status_setzen: {
        Args: { p_angaben?: Json; p_status: string; p_verkaufschance: string };
        Returns: string;
      };
      offerte_version_entfernen: { Args: { p_offerte: string }; Returns: number };
      offerte_version_erfassen: { Args: { p: Json; p_offerte: string }; Returns: number };
      offerte_werte_setzen: {
        Args: { p: Json; p_nur_leere?: boolean; p_offerte: string; p_quelle: string };
        Returns: undefined;
      };
      offerte_zurueck: {
        Args: { p_grund: string; p_offerte: string; p_ziel: string };
        Returns: undefined;
      };
      papierkorb: {
        Args: { p_limit?: number };
        Returns: {
          bezeichnung: string;
          geloescht_am: string;
          geloescht_von: string;
          id: string;
          tabelle: string;
        }[];
      };
      papierkorb_legen: { Args: { p_id: string; p_tabelle: string }; Returns: undefined };
      papierkorb_liste: {
        Args: { p_grenze?: number };
        Returns: {
          geloescht_am: string;
          geloescht_von: string;
          id: string;
          tabelle: string;
          titel: string;
        }[];
      };
      papierkorb_wiederherstellen: { Args: { p_id: string; p_tabelle: string }; Returns: boolean };
      papierkorb_zurueckholen: { Args: { p_id: string; p_tabelle: string }; Returns: undefined };
      partner_akte: { Args: { p_kontakt: string }; Returns: Json };
      partner_dubletten: {
        Args: {
          p_email?: string;
          p_name: string;
          p_ohne?: string;
          p_telefon?: string;
          p_uid?: string;
        };
        Returns: {
          grund: string;
          id: string;
          kundennummer: number;
          name: string;
          ort: string;
        }[];
      };
      partner_fristen_melden: { Args: { p_heute?: string }; Returns: number };
      person_austritt_setzen: {
        Args: { p_austritt: string; p_nachfolge?: string; p_person: string };
        Returns: undefined;
      };
      person_mit_link_anlegen: {
        Args: { p_name: string; p_rolle: string; p_sprache?: string; p_standort?: string };
        Returns: Json;
      };
      personal_akte: { Args: { p_person: string }; Returns: Json };
      personal_checklisten: { Args: Record<PropertyKey, never>; Returns: number };
      personal_fristen_melden: { Args: { p_heute?: string }; Returns: number };
      personal_gespraech_speichern: {
        Args: {
          p_art: string;
          p_datum: string;
          p_id?: string;
          p_naechstes?: string;
          p_notiz?: string;
          p_person: string;
        };
        Returns: string;
      };
      plan_auswahl: { Args: Record<PropertyKey, never>; Returns: Json };
      plan_einteilen: { Args: { p: Json }; Returns: undefined };
      plan_entfernen: { Args: { p: Json }; Returns: undefined };
      plz_auskunft: {
        Args: { p_plz: string };
        Returns: {
          breite: number;
          hoehe: number;
          kanton: string;
          laenge: number;
          ort: string;
          plz: string;
          sprache: string;
          standort: string;
        }[];
      };
      plz_gemeinden_offen: {
        Args: { p_limit?: number };
        Returns: {
          breite: number;
          laenge: number;
          plz: string;
        }[];
      };
      plz_gemeinden_speichern: { Args: { p_zeilen: Json }; Returns: number };
      portal_abmelden: { Args: { p_token: string }; Returns: undefined };
      portal_abmelden_alle: { Args: { p_token: string }; Returns: Json };
      portal_aktiv: { Args: Record<PropertyKey, never>; Returns: boolean };
      portal_anliegen_beantworten: {
        Args: { p_antwort: string; p_id: string; p_mail?: boolean };
        Returns: Json;
      };
      portal_anliegen_erfassen: {
        Args: {
          p_art: string;
          p_fassung?: string;
          p_id: string;
          p_objekt?: string;
          p_text: string;
          p_token: string;
        };
        Returns: Json;
      };
      portal_anliegen_liste: { Args: { p_kontakt: string }; Returns: Json };
      portal_anmelden: {
        Args: { p_code: string; p_email: string; p_mandant: string };
        Returns: Json;
      };
      portal_beleg: { Args: { p_fassung: string; p_token: string }; Returns: Json };
      portal_code_anfordern: { Args: { p_email: string; p_mandant: string }; Returns: Json };
      portal_dokument: { Args: { p_fassung: string; p_token: string }; Returns: Json };
      portal_einladen: {
        Args: { p_kontakt: string; p_objekt?: string; p_rolle?: string };
        Returns: Json;
      };
      portal_entsperren: { Args: { p_zugang: string }; Returns: undefined };
      portal_fassung_freigeben: {
        Args: {
          p_annahme_bis?: string;
          p_art: string;
          p_bezug: string;
          p_bytes: number;
          p_pfad: string;
          p_sha256: string;
          p_titel?: string;
        };
        Returns: Json;
      };
      portal_fassung_zurueckziehen: { Args: { p_grund: string; p_id: string }; Returns: undefined };
      portal_offerte_wunsch: {
        Args: {
          p_auswahl: string[];
          p_bemerkung?: string;
          p_fassung: string;
          p_id: string;
          p_token: string;
        };
        Returns: Json;
      };
      portal_person_einladen: {
        Args: {
          p_email: string;
          p_nachname: string;
          p_objekt: string;
          p_rolle: string;
          p_vorname: string;
        };
        Returns: Json;
      };
      portal_personen: { Args: { p_kontakt: string }; Returns: Json };
      portal_protokoll: {
        Args: { p_zugang: string };
        Returns: {
          am: string;
          details: Json;
          person: string;
          von: string;
          was: string;
        }[];
      };
      portal_sicht: { Args: { p_token: string }; Returns: Json };
      portal_sperren: { Args: { p_grund: string; p_zugang: string }; Returns: undefined };
      portal_sprache_setzen: { Args: { p_sprache: string; p_token: string }; Returns: Json };
      portal_stand: { Args: { p_kontakt: string }; Returns: Json };
      portal_termin_bestaetigen: {
        Args: { p_am: string; p_termin: string; p_token: string };
        Returns: Json;
      };
      portal_termin_verschieben: {
        Args: { p_am: string; p_id: string; p_termin: string; p_text: string; p_token: string };
        Returns: Json;
      };
      portal_unterschreiben: {
        Args: { p_code: string; p_fassung: string; p_token: string };
        Returns: Json;
      };
      portal_unterschrift_code: {
        Args: { p_erklaerungen: Json; p_fassung: string; p_token: string; p_zeichnung?: Json };
        Returns: Json;
      };
      portal_unterzeichner_entfernen: { Args: { p_id: string }; Returns: undefined };
      portal_unterzeichner_setzen: {
        Args: { p_fassung: string; p_funktion?: string; p_zugang: string };
        Returns: string;
      };
      portal_upload_abschliessen: { Args: { p_id: string; p_token: string }; Returns: Json };
      portal_upload_beginnen: {
        Args: {
          p_art: string;
          p_bytes: number;
          p_id: string;
          p_name: string;
          p_objekt?: string;
          p_token: string;
          p_typ: string;
        };
        Returns: Json;
      };
      portal_vertrag_freigeben: {
        Args: { p_bytes: number; p_sha256: string; p_token: string; p_werkvertrag: string };
        Returns: Json;
      };
      portal_vertrag_unterschrieben: {
        Args: { p_fassung: string; p_token: string };
        Returns: Json;
      };
      portal_vertrag_vorbereiten: {
        Args: {
          p_auswahl: string[];
          p_bemerkung?: string;
          p_fassung: string;
          p_id: string;
          p_token: string;
        };
        Returns: Json;
      };
      portal_vorschau: { Args: { p_zugang: string }; Returns: Json };
      posteingang_antworten: { Args: { p_mails: Json }; Returns: number };
      posteingang_aufgabe: {
        Args: { p_faellig: string; p_id: string; p_person: string; p_titel: string };
        Returns: string;
      };
      posteingang_aufnehmen: {
        Args: { p_mails: Json; p_person: string; p_postfach: string };
        Returns: number;
      };
      posteingang_auswertung: { Args: { p_wochen?: number }; Returns: Json };
      posteingang_erinnern: { Args: Record<PropertyKey, never>; Returns: number };
      posteingang_liefertermin: {
        Args: { p_bestellung: string; p_datum: string; p_id: string };
        Returns: undefined;
      };
      posteingang_nachholen: {
        Args: {
          p_bis: string;
          p_ende: boolean;
          p_mails: Json;
          p_ordner: string;
          p_person: string;
          p_postfach: string;
          p_schluessel: string;
        };
        Returns: number;
      };
      posteingang_nachholen_stand: {
        Args: { p_ordner: string; p_schluessel: string };
        Returns: Json;
      };
      posteingang_nachholen_uebersicht: { Args: Record<PropertyKey, never>; Returns: Json };
      posteingang_notiz: { Args: { p_id: string; p_text: string }; Returns: string };
      posteingang_notizen_von: {
        Args: { p_id: string };
        Returns: {
          am: string;
          id: string;
          kuerzel: string;
          person: string;
          text: string;
        }[];
      };
      posteingang_regel_loeschen: { Args: { p_id: string }; Returns: undefined };
      posteingang_regel_speichern: { Args: { p: Json }; Returns: string };
      posteingang_seit: { Args: Record<PropertyKey, never>; Returns: string };
      posteingang_setzen: {
        Args: { p?: Json; p_aktion: string; p_id: string };
        Returns: undefined;
      };
      posteingang_sortieren: { Args: { p: Json; p_id: string }; Returns: undefined };
      posteingang_team: { Args: Record<PropertyKey, never>; Returns: Json };
      posteingang_unsortiert: {
        Args: { p_limit: number };
        Returns: {
          abgeholt_von: string;
          betreff: string;
          eingang_am: string;
          id: string;
          kunde: string;
          outlook_id: string;
          postfach: string;
          von_email: string;
          von_name: string;
          vorschau: string;
        }[];
      };
      posteingang_zahlung_erfassen: { Args: { p: Json; p_id: string }; Returns: string };
      preis_import_anlegen: {
        Args: {
          p_dateiname: string;
          p_lieferant: string;
          p_quelle: string;
          p_vollstaendig?: boolean;
          p_zeilen: Json;
          p_zuordnung: Json;
        };
        Returns: Json;
      };
      preis_import_uebernehmen: {
        Args: { p_import: string; p_neu?: Json; p_zeilen?: number[] };
        Returns: Json;
      };
      preis_import_verwerfen: { Args: { p_import: string }; Returns: undefined };
      preise_importieren: { Args: { p_pruefen?: boolean; p_zeilen: Json }; Returns: Json };
      preise_regeln: { Args: Record<PropertyKey, never>; Returns: Json };
      preise_regeln_setzen: { Args: { p: Json }; Returns: undefined };
      projekt_akte: { Args: { p_id: string }; Returns: Json };
      projekt_bau_planen: { Args: { p?: Json; p_id: string }; Returns: string };
      projekt_bau_rueckgaengig: { Args: { p_id: string }; Returns: undefined };
      projekt_bau_zuruecknehmen: { Args: { p_id: string }; Returns: undefined };
      projekt_beteiligt_entfernen: { Args: { p_id: string }; Returns: undefined };
      projekt_beteiligt_setzen: {
        Args: { p_kontakt: string; p_notiz?: string; p_projekt: string; p_rolle: string };
        Returns: string;
      };
      projekt_feiertage: {
        Args: { p_bis: string; p_projekt: string; p_von: string };
        Returns: string[];
      };
      projekt_greiferzettel: {
        Args: { p_projekt: string };
        Returns: {
          artikel: string;
          artikel_id: string;
          artikelnummer: string;
          bestand: number;
          bezeichnung: string;
          einheit: string;
          entnommen: number;
          frei: number;
          gemeldet: boolean;
          gruppe: string;
          lagerort_id: string;
          lagerplatz: string;
          material_id: string;
          menge: number;
          nr: number;
          reserviert: number;
          sicher: boolean;
          von_hand: boolean;
          zu_bestellen: number;
        }[];
      };
      projekt_mangel_erledigen: {
        Args: { p_erledigt: boolean; p_id: string; p_notiz?: string };
        Returns: undefined;
      };
      projekt_mangel_speichern: {
        Args: { p: Json; p_id: string; p_projekt: string };
        Returns: string;
      };
      projekt_material_entfernen: { Args: { p_material: string }; Returns: undefined };
      projekt_material_hinzufuegen: {
        Args: { p_artikel: string; p_menge: number; p_projekt: string };
        Returns: string;
      };
      projekt_material_vorschlagen: { Args: { p_projekt: string }; Returns: number };
      projekt_ruesten: { Args: { p: Json; p_projekt: string }; Returns: number };
      projekt_schritt_setzen: {
        Args: { p: Json; p_projekt: string; p_schluessel: string };
        Returns: undefined;
      };
      projekt_vermerken: {
        Args: { p_art: string; p_projekt: string; p_text: string };
        Returns: string;
      };
      projekt_zeitplan_speichern: { Args: { p: Json; p_id: string }; Returns: undefined };
      quellen_lauf: {
        Args: {
          p_aktualisiert: number;
          p_beginn?: string;
          p_gelesen: number;
          p_meldung: string;
          p_neu: number;
          p_ok: boolean;
          p_quelle: string;
        };
        Returns: undefined;
      };
      rapport_abschliessen: { Args: { p?: Json; p_id: string }; Returns: undefined };
      rapport_oeffnen: { Args: { p_id: string }; Returns: undefined };
      rapport_speichern: { Args: { p: Json }; Returns: string };
      rapport_visieren: { Args: { p_id: string; p_rueckfrage?: string }; Returns: undefined };
      rechnung_angaben: { Args: { p: Json; p_id: string }; Returns: undefined };
      rechnung_ausbuchen: {
        Args: { p_art: string; p_betrag: number; p_grund: string; p_id: string };
        Returns: undefined;
      };
      rechnung_entwurf: { Args: { p: Json }; Returns: string };
      rechnung_mahnen: { Args: { p_id: string }; Returns: number };
      rechnung_mahnsperre: {
        Args: { p_bis: string; p_grund: string; p_id: string };
        Returns: undefined;
      };
      rechnung_notiz: { Args: { p_art: string; p_id: string; p_text: string }; Returns: undefined };
      rechnung_speichern: { Args: { p: Json; p_id: string }; Returns: undefined };
      rechnung_stellen: { Args: { p_datum?: string; p_id: string }; Returns: string };
      rechnung_stornieren: { Args: { p_grund: string; p_id: string }; Returns: undefined };
      rechnung_verlauf: { Args: { p_id: string }; Returns: Json };
      rechnung_visieren: { Args: { p_bemerkung?: string; p_id: string }; Returns: undefined };
      rechnung_zusage: {
        Args: { p_bis: string; p_id: string; p_text: string };
        Returns: undefined;
      };
      rechnungen_heute: { Args: Record<PropertyKey, never>; Returns: Json };
      rechnungen_uebersicht: { Args: Record<PropertyKey, never>; Returns: Json };
      rechnungen_zum_visum: {
        Args: Record<PropertyKey, never>;
        Returns: {
          art: string;
          datum: string;
          id: string;
          kunde: string;
          mwst_rappen: number;
          netto_rappen: number;
          nummer: string;
          positionen: Json;
          projekt_id: string;
          projekt_nummer: string;
          projekt_titel: string;
          titel: string;
          total_rappen: number;
          visum_am: string;
          visum_bemerkung: string;
          visum_name: string;
        }[];
      };
      referenzen_vorschlaege: {
        Args: Record<PropertyKey, never>;
        Returns: {
          auftraggeber: string;
          jahr: number;
          leistung_kwp: number;
          ort: string;
          projekt_id: string;
          sprache: string;
          titel: string;
        }[];
      };
      region_fuer_plz: { Args: { p_plz: string }; Returns: string };
      registrier_link_einloesen: { Args: { p_email: string; p_schluessel: string }; Returns: Json };
      registrier_link_erstellen: { Args: { p_person: string }; Returns: string };
      registrier_link_pruefen: { Args: { p_schluessel: string }; Returns: Json };
      reklamation_speichern: { Args: { p: Json }; Returns: string };
      ressource_eintrag_erfassen: {
        Args: {
          p_art: string;
          p_datum: string;
          p_dokument?: string;
          p_ergebnis?: string;
          p_fahrzeug: string;
          p_geraet: string;
          p_id: string;
          p_km?: number;
          p_kosten_rappen?: number;
          p_liter?: number;
          p_naechste?: string;
          p_text?: string;
        };
        Returns: string;
      };
      ressource_reservieren: {
        Args: {
          p_art?: string;
          p_bis: string;
          p_einsatz?: string;
          p_fahrzeug: string;
          p_geraet: string;
          p_id: string;
          p_person?: string;
          p_von: string;
          p_zweck?: string;
        };
        Returns: string;
      };
      ressource_reservierung_aufheben: { Args: { p_id: string }; Returns: undefined };
      ressource_schaden_setzen: {
        Args: {
          p_eintrag: string;
          p_erledigung?: string;
          p_kosten_rappen?: number;
          p_stand: string;
        };
        Returns: undefined;
      };
      ressource_uebergeben: {
        Args: {
          p_fahrzeug: string;
          p_geraet: string;
          p_in_fahrzeug?: string;
          p_person: string;
          p_text?: string;
          p_zurueck_bis?: string;
        };
        Returns: undefined;
      };
      richtpreis: { Args: { p_kwp: number; p_speicher: boolean }; Returns: Json };
      rueckmeldung_beantworten: {
        Args: { p_antwort: string; p_id: string; p_status: string };
        Returns: undefined;
      };
      rueckmeldung_entscheiden: {
        Args: { p_entscheid: string; p_id: string; p_notiz: string };
        Returns: undefined;
      };
      rueckmeldung_melden: {
        Args: {
          p_bereich: string;
          p_erwartet: string;
          p_prio: string;
          p_text: string;
          p_titel: string;
          p_umgebung: string;
        };
        Returns: Json;
      };
      ruestliste: {
        Args: { p_projekt: string };
        Returns: {
          artikel_id: string;
          artikelnummer: string;
          bezeichnung: string;
          einheit: string;
          frei: number;
          lagerort_id: string;
          lagerplatz: string;
          material_id: string;
          offen: number;
          reserviert: number;
        }[];
      };
      runde_5_rappen: { Args: { p_rappen: number }; Returns: number };
      runde_franken: { Args: { p_rappen: number }; Returns: number };
      sammelbestellung: { Args: { p_lieferant?: string }; Returns: Json };
      seriennummern_erfassen: { Args: { p: Json; p_bestellung: string }; Returns: number };
      service_akte: { Args: { p_id: string }; Returns: Json };
      service_aus_website: { Args: { p: Json }; Returns: Json };
      service_checkliste: {
        Args: { p_erledigt: boolean; p_id: string; p_nr: number };
        Returns: undefined;
      };
      service_checkliste_dazu: { Args: { p_id: string; p_text: string }; Returns: undefined };
      service_einsatz: {
        Args: {
          p_dauer: number;
          p_id: string;
          p_person: string;
          p_team: string[];
          p_termin: string;
        };
        Returns: undefined;
      };
      service_eintrag: {
        Args: { p_art: string; p_id: string; p_text: string };
        Returns: undefined;
      };
      service_eintrag_handy: {
        Args: { p_am?: string; p_art: string; p_eintrag: string; p_id: string; p_text: string };
        Returns: undefined;
      };
      service_eskalieren: { Args: Record<PropertyKey, never>; Returns: number };
      service_kunde_aus_meldung: { Args: { p_id: string }; Returns: string };
      service_leitstand: { Args: Record<PropertyKey, never>; Returns: Json };
      service_notiz: { Args: { p_id: string; p_text: string }; Returns: undefined };
      service_personen: {
        Args: Record<PropertyKey, never>;
        Returns: {
          id: string;
          name: string;
        }[];
      };
      service_seriennummer: {
        Args: { p_id: string; p_nr: number; p_seriennummer: string };
        Returns: undefined;
      };
      service_termin_verschieben: {
        Args: { p_datum: string; p_id: string; p_person?: string };
        Returns: undefined;
      };
      service_zuordnen: {
        Args: { p_anlage?: string; p_id: string; p_kontakt: string; p_objekt?: string };
        Returns: undefined;
      };
      service_zuteilen: { Args: { p_fall: string; p_person: string }; Returns: undefined };
      setze_naechste_kundennummer: { Args: { p_naechste: number }; Returns: undefined };
      setze_stand: {
        Args: { p_angaben?: Json; p_geschaeft: string; p_ziel: string };
        Returns: string;
      };
      show_limit: { Args: Record<PropertyKey, never>; Returns: number };
      show_trgm: { Args: { "": string }; Returns: string[] };
      sicherung_abschliessen: {
        Args: {
          p_anzahl?: Json;
          p_bytes?: number;
          p_fehler?: string;
          p_id: string;
          p_ok: boolean;
          p_pfad?: string;
        };
        Returns: undefined;
      };
      sicherung_aufraeumen: {
        Args: Record<PropertyKey, never>;
        Returns: {
          id: string;
          pfad: string;
        }[];
      };
      sicherung_beginnen: {
        Args: { p_art: string; p_person?: string; p_slot: string };
        Returns: string;
      };
      sicherung_einspielen: { Args: { p_lauf: string }; Returns: Json };
      sicherung_faellig: { Args: { p_jetzt?: string }; Returns: string };
      sicherung_offen: {
        Args: { p_ids?: string[]; p_limit?: number };
        Returns: {
          id: string;
          kontakt_id: string;
          kunde: string;
          kundennummer: number;
          name: string;
          ordner: string;
          speicher_pfad: string;
        }[];
      };
      sicherung_puffern: {
        Args: { p_lauf: string; p_tabelle: string; p_teil: number; p_zeilen: Json };
        Returns: undefined;
      };
      sicherung_sharepoint: { Args: { p_id: string; p_stand: Json }; Returns: undefined };
      sicherung_tabelle: {
        Args: { p_ab?: number; p_anzahl?: number; p_tabelle: string };
        Returns: Json;
      };
      sicherung_tabellen: {
        Args: Record<PropertyKey, never>;
        Returns: {
          stufe: number;
          tabelle: string;
        }[];
      };
      sicherung_teil: {
        Args: { p_ab: number; p_anzahl: number; p_tabelle: string };
        Returns: string;
      };
      sicherung_wiederhergestellt: {
        Args: { p_anzahl: Json; p_id: string; p_person: string };
        Returns: undefined;
      };
      sms_anfrage: {
        Args: { p_inhalt: Json; p_url: string; p_zeitlimit_ms?: number };
        Returns: number;
      };
      sms_antwort: {
        Args: { p_id: number };
        Returns: {
          fehler: string;
          inhalt: string;
          status: number;
          zeitlimit: boolean;
        }[];
      };
      sms_erinnerungen: {
        Args: { p_datum: string };
        Returns: {
          ausgang_fehler: string;
          ausgang_id: string;
          ausgang_status: string;
          handy: boolean;
          kontakt_id: string;
          name: string;
          schluessel: string;
          sprache: string;
          telefon: string;
          termin_am: string;
          text: string;
          verkaufschance_id: string;
        }[];
      };
      sms_erinnerungen_senden: {
        Args: { p_automatisch?: boolean; p_datum: string; p_leads?: string[] };
        Returns: number;
      };
      social_ablehnen: { Args: { p_grund: string; p_id: string }; Returns: undefined };
      social_beanspruchen: {
        Args: { p_id?: string; p_limit?: number };
        Returns: {
          alt_daten: Json | null;
          alt_id: string | null;
          bilder: NonNullable<Json>;
          datum: string | null;
          details: NonNullable<Json>;
          ergebnis: NonNullable<Json>;
          erstellt_am: string;
          erstellt_von: string | null;
          format: string | null;
          freigegeben_am: string | null;
          freigegeben_von: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          geplant_am: string | null;
          id: string;
          idee: string | null;
          kampagne_id: string | null;
          mandant: string;
          netzwerke: string[];
          sprache: string | null;
          status: string;
          texte: NonNullable<Json>;
          thema: string | null;
          verfasst_von: string | null;
          veroeffentlicht_am: string | null;
          zeit: string | null;
        }[];
        SetofOptions: {
          from: "*";
          to: "social_posts";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      social_einspielen: {
        Args: { p_posts: Json };
        Returns: {
          id: string;
          ohne_bild: boolean;
          schluessel: string;
        }[];
      };
      social_ergebnis: { Args: { p_ergebnis: Json; p_id: string }; Returns: undefined };
      social_erledigt: { Args: { p_id: string }; Returns: undefined };
      social_freigeben: { Args: { p_id: string; p_zeitpunkt?: string }; Returns: undefined };
      social_gepostet: {
        Args: { p_id: string; p_links?: Json; p_netz?: string };
        Returns: undefined;
      };
      social_konto_genutzt: {
        Args: {
          p_ablauf: string;
          p_dienst: string;
          p_fehler: string;
          p_refresh: string;
          p_token: string;
        };
        Returns: undefined;
      };
      social_konto_lesen: {
        Args: { p_dienst: string };
        Returns: {
          ablauf: string;
          konto: Json;
          name: string;
          refresh: string;
          token: string;
        }[];
      };
      social_konto_speichern: {
        Args: {
          p_ablauf: string;
          p_dienst: string;
          p_konto: Json;
          p_name: string;
          p_person: string;
          p_refresh: string;
          p_token: string;
        };
        Returns: undefined;
      };
      social_metricool_ergebnis: { Args: { p_ergebnis: Json; p_id: string }; Returns: undefined };
      social_metricool_zurueck: { Args: { p_id: string }; Returns: undefined };
      social_verbindungen: {
        Args: Record<PropertyKey, never>;
        Returns: {
          ablauf: string;
          dienst: string;
          fehler: string;
          konten: Json;
          name: string;
          verbunden: boolean;
          verbunden_am: string;
          von: string;
          zuordnung: Json;
        }[];
      };
      social_von_hand_melden: { Args: Record<PropertyKey, never>; Returns: number };
      social_zuordnung_setzen: {
        Args: { p_konto: string; p_netzwerk: string; p_sprache: string };
        Returns: undefined;
      };
      social_zur_freigabe: { Args: { p_id: string }; Returns: undefined };
      social_zurueckziehen: { Args: { p_id: string }; Returns: undefined };
      social_zustand_anlegen: {
        Args: {
          p_dienst: string;
          p_person: string;
          p_pruefwert: string;
          p_sprache: string;
          p_zustand: string;
        };
        Returns: undefined;
      };
      social_zustand_einloesen: {
        Args: { p_zustand: string };
        Returns: {
          dienst: string;
          person_id: string;
          pruefwert: string;
          sprache: string;
        }[];
      };
      spesen_ablehnen: { Args: { p_grund: string; p_id: string }; Returns: undefined };
      spesen_auszahlen: { Args: { p_datum?: string; p_ids: string[] }; Returns: number };
      spesen_auszahlung: {
        Args: { p_art?: string; p_datum?: string; p_ids: string[]; p_titel?: string };
        Returns: string;
      };
      spesen_geprueft: { Args: { p_ids: string[] }; Returns: number };
      spesen_projekte: {
        Args: Record<PropertyKey, never>;
        Returns: {
          id: string;
          nummer: string;
          titel: string;
        }[];
      };
      spesen_rueckfrage: { Args: { p_id: string; p_text: string }; Returns: undefined };
      spesen_stornieren: { Args: { p_grund: string; p_id: string }; Returns: undefined };
      standort_fuer_plz: { Args: { p_plz: string }; Returns: string };
      submission_checkliste: {
        Args: { p_erledigt: boolean; p_id: string; p_schluessel: string };
        Returns: Json;
      };
      submission_protokoll: { Args: { p_id: string; p_zeilen: Json }; Returns: number };
      submission_pruefen: { Args: { p_id: string }; Returns: undefined };
      submission_speichern: { Args: { p: Json; p_id: string }; Returns: undefined };
      taetigkeit_anforderung_speichern: {
        Args: { p: Json; p_schluessel: string };
        Returns: undefined;
      };
      tag_erinnern: { Args: { p_jetzt?: string }; Returns: number };
      tag_verschieben: { Args: { p_art: string; p_bis: string; p_id: string }; Returns: undefined };
      tagesfoto_erinnern: { Args: Record<PropertyKey, never>; Returns: number };
      tagesfoto_offen: { Args: Record<PropertyKey, never>; Returns: Json };
      team_anlaesse: { Args: { p_tag?: string }; Returns: Json };
      team_anlass_zeigen: { Args: { p_zeigen: boolean }; Returns: undefined };
      team_heute: { Args: Record<PropertyKey, never>; Returns: Json };
      team_kurse: { Args: { p_jahr?: number }; Returns: Json };
      team_uebersicht: { Args: { p_tag?: string }; Returns: Json };
      termin_link_buchen: {
        Args: { p_beginn: string; p_notiz?: string; p_schluessel: string };
        Returns: Json;
      };
      termin_link_senden: { Args: { p_kanal?: string; p_verkaufschance: string }; Returns: Json };
      termin_link_zeiten: { Args: { p_schluessel: string }; Returns: Json };
      termin_vermerken: {
        Args: { p_person: string; p_text: string; p_verkaufschance: string };
        Returns: undefined;
      };
      tranche_meilenstein: { Args: { p_id: string }; Returns: Json };
      tranche_verrechnen: { Args: { p_id: string }; Returns: string };
      unterschrift_portal: { Args: Record<PropertyKey, never>; Returns: Json };
      unterschrift_portal_setzen: { Args: { p_an: boolean }; Returns: Json };
      versand_ergebnisse: {
        Args: { p_ids: string[] };
        Returns: {
          abgemeldet: number;
          geklickt: number;
          geoeffnet: number;
          gesendet: number;
          leads: number;
          versand_id: string;
        }[];
      };
      vk_aus_ek: { Args: { p_ek: number; p_marge: number; p_skonto: number }; Returns: number };
      wareneingang_buchen: { Args: { p: Json; p_id: string }; Returns: string };
      wartung_angebot_senden: { Args: { p_anlagen: string[]; p_paket?: string }; Returns: number };
      wartung_angebot_stand: { Args: { p_anlage: string; p_stand: string }; Returns: undefined };
      wartung_ankuendigen: { Args: { p_id: string }; Returns: string };
      wartung_ankuendigungen: { Args: Record<PropertyKey, never>; Returns: number };
      wartung_erledigt: {
        Args: { p_am?: string; p_id: string; p_notiz?: string };
        Returns: string;
      };
      wartung_jahreslauf: { Args: Record<PropertyKey, never>; Returns: number };
      wartung_kuendigen: { Args: { p_am?: string; p_id: string }; Returns: string };
      wartung_kuendigung_zuruecknehmen: { Args: { p_id: string }; Returns: undefined };
      wartung_laeuft_bis: {
        Args: { p_jahre: number; p_start: string; p_stichtag?: string };
        Returns: string;
      };
      wartung_rechnung_erstellen: { Args: { p_id: string }; Returns: string };
      wartung_tarif: { Args: { p_kwp: number; p_paket: string }; Returns: number };
      wartung_termin_setzen: {
        Args: { p_bis: string; p_id: string; p_person: string; p_von: string };
        Returns: undefined;
      };
      wartung_vorjahr: { Args: { p_vertrag: string }; Returns: Json };
      website_zahlen: {
        Args: { p_bis: string; p_von: string };
        Returns: {
          anzahl: number;
          besucher: number;
          ereignis: string;
          letzter_tag: string;
          quelle: string;
          teil: string;
        }[];
      };
      website_zahlen_einlesen: {
        Args: { p_bis: string; p_mandant: string; p_tage: Json; p_von: string };
        Returns: number;
      };
      werbe_kampagne_papierkorb: { Args: { p_id: string }; Returns: undefined };
      werbe_kampagne_speichern: { Args: { p: Json }; Returns: string };
      werbe_kosten_einlesen: { Args: { p_mandant: string; p_zeilen: Json }; Returns: Json };
      werbe_kosten_erfassen: {
        Args: {
          p_impressionen?: number;
          p_kampagne: string;
          p_klicks?: number;
          p_kosten: number;
          p_monat: string;
        };
        Returns: undefined;
      };
      werbung_anfragen: {
        Args: { p_bis: string; p_von: string };
        Returns: {
          anzeige: string;
          auftrag_am: string;
          bereich: string;
          besichtigung_am: string;
          betrag_rappen: number;
          deckungsbeitrag_rappen: number;
          eingang_am: string;
          gclid: string;
          kampagne_ref: string;
          kanal: string;
          keyword: string;
          nummer: string;
          offerte_am: string;
          verkaufschance_id: string;
          verloren_am: string;
          werbe_kampagne_id: string;
          zielseite: string;
        }[];
      };
      werbung_auftraege: {
        Args: Record<PropertyKey, never>;
        Returns: {
          auftrag_am: string;
          betrag_rappen: number;
          deckungsbeitrag_rappen: number;
          kanal: string;
          kunde: string;
          nummer: string;
          projekt_id: string;
          projekt_nummer: string;
          verkaufschance_id: string;
        }[];
      };
      werbung_auftrag_setzen: {
        Args: { p_betrag: number; p_db: number; p_verkaufschance: string };
        Returns: undefined;
      };
      werbung_entscheide: {
        Args: Record<PropertyKey, never>;
        Returns: {
          budget_alt_rappen: number;
          budget_neu_rappen: number;
          entscheid: string;
          entschieden_am: string;
          entschieden_von: string;
          grund: string;
          id: string;
          monat: string;
          von_name: string;
          vorschlag: string;
          werbe_kampagne_id: string;
          zahlen: Json;
        }[];
      };
      werbung_entscheiden: {
        Args: {
          p_budget_neu: number;
          p_entscheid: string;
          p_grund: string;
          p_kampagne: string;
          p_monat: string;
          p_vorschlag: string;
          p_zahlen?: Json;
        };
        Returns: string;
      };
      werbung_kampagnen: {
        Args: Record<PropertyKey, never>;
        Returns: {
          alt_daten: Json | null;
          alt_id: string | null;
          bereich: string;
          erstellt_am: string;
          erstellt_von: string | null;
          extern_id: string | null;
          geaendert_am: string;
          geloescht_am: string | null;
          id: string;
          kanal: string;
          mandant: string;
          name: string;
          notiz: string | null;
          reihenfolge: number;
          saison_monate: number[];
          start_ab: string | null;
          status: string;
          tagesbudget_rappen: number;
          zielwert_rappen: number | null;
        }[];
        SetofOptions: {
          from: "*";
          to: "werbe_kampagnen";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      werbung_kosten: {
        Args: { p_bis: string; p_von: string };
        Returns: {
          anzeige: string;
          anzeigengruppe: string;
          bereich: string;
          conversions: number;
          ebene: string;
          impressionen: number;
          kampagne_name: string;
          kampagne_ref: string;
          kanal: string;
          keyword: string;
          klicks: number;
          kosten_rappen: number;
          monat: string;
          schluessel: string;
          werbe_kampagne_id: string;
          zielseite: string;
        }[];
      };
      werbung_rueckmeldung: {
        Args: { p_mandant: string };
        Returns: {
          conversion_name: string;
          conversion_time: string;
          gclid: string;
          waehrung: string;
          wert: number;
        }[];
      };
      werkvertrag_anzahlungsrechnung: { Args: { p_werkvertrag: string }; Returns: string };
      werkvertrag_status: { Args: { p?: Json; p_id: string; p_ziel: string }; Returns: undefined };
      wetter_baustellen: { Args: Record<PropertyKey, never>; Returns: Json };
      wetter_plz: { Args: Record<PropertyKey, never>; Returns: string[] };
      wetter_speichern: { Args: { p_lauf?: string; p_zeilen: Json }; Returns: number };
      wochenplan: { Args: { p_bis: string; p_von: string }; Returns: Json };
      zahllauf_anlegen: {
        Args: {
          p_datum: string;
          p_firma: string;
          p_ids: string[];
          p_konto: string;
          p_notiz?: string;
        };
        Returns: string;
      };
      zahllauf_erledigt: { Args: { p_id: string }; Returns: undefined };
      zahllauf_freigeben: { Args: { p_id: string }; Returns: undefined };
      zahllauf_verwerfen: { Args: { p_id: string }; Returns: undefined };
      zahlungsplan_berechnen: {
        Args: {
          p_baubeginn?: string;
          p_kondition: string;
          p_sprache: string;
          p_unterzeichnet: string;
          p_wert: number;
        };
        Returns: {
          betrag_rappen: number;
          bezeichnung: string;
          faellig_am: string;
          nr: number;
        }[];
      };
      zahlungsplan_vorschlag: {
        Args: {
          p_baubeginn?: string;
          p_sprache: string;
          p_unterzeichnet: string;
          p_wert: number;
          p_zahlung: Json;
        };
        Returns: {
          betrag_rappen: number;
          bezeichnung: string;
          faellig_am: string;
          nr: number;
        }[];
      };
      zahlungsstand_projekte: { Args: { p_alle?: boolean }; Returns: Json };
      zeit_kalender: { Args: { p_bis: string; p_von: string }; Returns: Json };
      zeit_pause: { Args: { p: Json }; Returns: undefined };
      zeit_plan: { Args: { p_bis: string; p_von: string }; Returns: Json };
      zeit_speichern: { Args: { p: Json }; Returns: string };
      zeit_starten: { Args: { p: Json }; Returns: string };
      zeit_stoppen: { Args: { p: Json }; Returns: undefined };
      zeit_tage: { Args: { p_bis: string; p_person: string; p_von: string }; Returns: Json };
      zeit_team: { Args: { p: Json }; Returns: number };
      zeit_team_starten: { Args: { p: Json }; Returns: number };
      zeit_team_stoppen: { Args: { p: Json }; Returns: number };
      zeit_weiter: { Args: { p: Json }; Returns: undefined };
      zeiten_exportieren: { Args: { p_ids: string[] }; Returns: string };
      zeiten_pruefen: { Args: { p_ids: string[] }; Returns: number };
      zeiten_vergessen_melden: { Args: Record<PropertyKey, never>; Returns: number };
      zeiten_woche_bestaetigen: { Args: { p_woche: string }; Returns: undefined };
      zeiten_wochenblatt: { Args: { p_montag: string }; Returns: Json };
      zeiterfassung: { Args: { p_jahr: number; p_montag: string }; Returns: Json };
      zeitkonto_setzen: {
        Args: {
          p_ferien: number;
          p_jahr: number;
          p_notiz?: string;
          p_person: string;
          p_saldo_min: number;
        };
        Returns: undefined;
      };
      zeitplan_ergebnis: {
        Args: { p_job: string; p_meldung: string; p_ok: boolean };
        Returns: undefined;
      };
      zeitplan_faellig: { Args: { p_job: string; p_minuten: number }; Returns: boolean };
      zeitplan_laeufe: {
        Args: Record<PropertyKey, never>;
        Returns: {
          job: string;
          meldung: string;
          ok: boolean;
          zuletzt_am: string;
        }[];
      };
      zu_bestellen: {
        Args: Record<PropertyKey, never>;
        Returns: {
          baubeginn: string;
          bestellen_bis: string;
          kunde: string;
          nummer: string;
          ort: string;
          projekt_id: string;
          zeilen_fehlen: number;
          zeilen_ohne_artikel: number;
        }[];
      };
      zuteilung_korrektur_rueckgaengig: { Args: Record<PropertyKey, never>; Returns: number };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const;
