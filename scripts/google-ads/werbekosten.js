/* global AdsApp, UrlFetchApp, Logger */
/* eslint-disable no-unused-vars -- Google ruft main() selbst auf */
/**
 * Google-Ads-Skript «Werbekosten an Halora Work» (Entscheid 0069).
 *
 * Liest jeden Morgen die Kosten der letzten 7 Tage je Kampagne, Keyword und Anzeige (GAQL) und schickt sie an
 * Halora Work. Neusenden überschreibt dieselben Tage, darum sind spät gebuchte Klicks am nächsten Tag korrigiert.
 *
 * Einrichten (einmal, im Google-Ads-Konto von Halora):
 *  1. Tools › Massenaktionen › Skripts › «+» › neues Skript, diesen Text einfügen.
 *  2. Unten ZIEL_URL und SCHLUESSEL eintragen (Schlüssel = Supabase-Secret WERBUNG_SCHLUESSEL, mindestens
 *     24 Zeichen). Den Schlüssel nirgends sonst speichern.
 *  3. «Vorschau» drücken: im Log steht «gesendet: … geschrieben: …». Dann «Speichern» und Häufigkeit
 *     «Täglich, 05:00» wählen.
 * Das Skript liest nur. Es ändert in Google Ads nichts (kein Budget, keine Kampagne).
 */

var ZIEL_URL = 'https://iklwyrbktotucwewkxlj.supabase.co/functions/v1/werbung'
var SCHLUESSEL = 'HIER_DEN_SCHLUESSEL_EINTRAGEN'
var PAKET = 1000

function main() {
  if (SCHLUESSEL.length < 24 || SCHLUESSEL.indexOf('HIER_') === 0) {
    throw new Error('Bitte SCHLUESSEL eintragen (mindestens 24 Zeichen).')
  }
  var zeilen = [].concat(kampagnen()).concat(keywords()).concat(anzeigen())
  for (var i = 0; i < zeilen.length; i += PAKET) {
    senden(zeilen.slice(i, i + PAKET))
  }
  Logger.log('Zeilen insgesamt: ' + zeilen.length)
}

/** Kosten je Kampagne und Tag. */
function kampagnen() {
  return lesen(
    'SELECT segments.date, campaign.id, campaign.name, metrics.impressions, metrics.clicks, metrics.cost_micros, ' +
      'metrics.conversions FROM campaign WHERE segments.date DURING LAST_7_DAYS AND metrics.impressions > 0',
    function (r) {
      return basis(r, 'kampagne', '', '', '')
    },
  )
}

/** Kosten je Keyword (Suchbegriff, auf den geboten wird) mit Zielseite. */
function keywords() {
  return lesen(
    'SELECT segments.date, campaign.id, campaign.name, ad_group.id, ad_group.name, ad_group_criterion.criterion_id, ' +
      'ad_group_criterion.keyword.text, ad_group_criterion.keyword.match_type, ad_group_criterion.final_urls, ' +
      'metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.conversions FROM keyword_view ' +
      'WHERE segments.date DURING LAST_7_DAYS AND metrics.impressions > 0',
    function (r) {
      var k = r.adGroupCriterion
      var z = basis(r, 'keyword', r.adGroup.id, r.adGroup.name, k.criterionId)
      z.keyword = k.keyword.text
      z.keyword_typ = String(k.keyword.matchType)
      z.zielseite = (k.finalUrls || [])[0] || null
      return z
    },
  )
}

/** Kosten je Anzeige mit Zielseite ({creative} im Suffix = Anzeigen-ID). */
function anzeigen() {
  return lesen(
    'SELECT segments.date, campaign.id, campaign.name, ad_group.id, ad_group.name, ad_group_ad.ad.id, ' +
      'ad_group_ad.ad.name, ad_group_ad.ad.type, ad_group_ad.ad.final_urls, metrics.impressions, metrics.clicks, ' +
      'metrics.cost_micros, metrics.conversions FROM ad_group_ad ' +
      'WHERE segments.date DURING LAST_7_DAYS AND metrics.impressions > 0',
    function (r) {
      var a = r.adGroupAd.ad
      var z = basis(r, 'anzeige', r.adGroup.id, r.adGroup.name, a.id)
      z.anzeige = a.name || String(a.type) + ' ' + a.id
      z.zielseite = (a.finalUrls || [])[0] || null
      return z
    },
  )
}

function basis(r, ebene, gruppeId, gruppe, schluessel) {
  return {
    tag: r.segments.date,
    ebene: ebene,
    kampagne_id: String(r.campaign.id),
    kampagne: r.campaign.name,
    anzeigengruppe_id: String(gruppeId || ''),
    anzeigengruppe: gruppe || null,
    schluessel: String(schluessel || ''),
    impressionen: Number(r.metrics.impressions || 0),
    klicks: Number(r.metrics.clicks || 0),
    kosten_micros: Number(r.metrics.costMicros || 0),
    conversions: Number(r.metrics.conversions || 0),
  }
}

function lesen(gaql, umwandeln) {
  var aus = []
  var it = AdsApp.search(gaql)
  while (it.hasNext()) aus.push(umwandeln(it.next()))
  return aus
}

function senden(zeilen) {
  var r = UrlFetchApp.fetch(ZIEL_URL, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + SCHLUESSEL },
    payload: JSON.stringify({ zeilen: zeilen }),
    muteHttpExceptions: true,
  })
  var code = r.getResponseCode()
  if (code !== 200) throw new Error('Halora Work antwortet ' + code + ': ' + r.getContentText().slice(0, 200))
  var j = JSON.parse(r.getContentText())
  Logger.log('gesendet: ' + zeilen.length + ' gültig: ' + j.gueltig + ' geschrieben: ' + j.geschrieben)
}
