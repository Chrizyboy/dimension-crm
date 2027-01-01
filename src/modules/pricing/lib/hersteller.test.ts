import { expect, it } from 'vitest'
import { herstellerStufe } from './hersteller'

it('ordnet Hersteller nach Chris’ Liste', () => {
  expect(herstellerStufe('Huawei · Wechselrichter')).toBe('standard')
  expect(herstellerStufe('JA Solar · Module')).toBe('standard')
  expect(herstellerStufe('K2 Systems · Unterkonstruktion')).toBe('standard')
  expect(herstellerStufe('Mitsubishi Electric · Klimaanlage')).toBe('standard')
  expect(herstellerStufe('Daikin · Klimaanlage')).toBe('standard')
  expect(herstellerStufe('SMA · Wechselrichter')).toBe('moeglich')
  expect(herstellerStufe('SolarEdge · Optimierer')).toBe('andere')
  // «sma» nur als ganzes Wort, nicht in «Smartfox».
  expect(herstellerStufe('Smartfox · Energiemanagement')).toBe('andere')
})
