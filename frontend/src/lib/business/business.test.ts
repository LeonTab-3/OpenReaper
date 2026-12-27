import { describe, expect, it, test } from 'vitest';
import { budgetPlan, domainNames, money, numbers, parsePlan, planText } from './plan';
import { missionRequest } from './request';
import { shopPage } from './shopPage';
import { templateFor } from './templates';

describe('missionRequest', () => {
  it.each([
    ['Ich hab 500 Euro Budget. Bitte baue mir in den nächsten drei Tagen ein Unternehmen auf', 500, ''],
    ['Bau mir ein Business', 500, ''],
    ['Baue mir einen Online-Shop für Kerzen mit 1.000 Euro Budget', 1000, 'Kerzen'],
    ['Erstell mir ein Startup rund um Hundebetten für 250 €', 250, 'Hundebetten'],
    ['Reaper, gründe eine Firma für vegane Snacks!', 500, 'vegane Snacks'],
    ['build me a business', 500, ''],
    ['Build me a business with 2000 euros', 2000, ''],
    ['Bau mir ein Business mit €2000', 2000, ''],
    ['Mach mir ein kleines neues Business', 500, ''],
  ])('%s', (said, budget, idea) => expect(missionRequest(said)).toMatchObject({ budget, idea }));

  it.each(['Was ist ein Unternehmen?', 'Erstelle eine Rechnung für meine Firma', 'Wie baue ich ein Business auf?', 'Mach einen Termin mit einer Firma', 'Hallo', 'Öffne den App Store', 'Mach ein Foto vom Shop', 'Erstell eine Mail an Firma Müller', 'Mach einen Termin beim Shop', 'Starte eine Suche nach Shop', 'Make a playlist for store'])(
    'leaves other requests alone: %s',
    (said) => expect(missionRequest(said)).toBeNull(),
  );
  it.each([
    ['Ich hab 500 Euro. Baue mir in den nächsten drei Tagen ein Unternehmen auf', 'drei Tage'],
    ['Bau mir innerhalb von 2 Wochen ein Business', '2 Wochen'],
    ['Bau mir in einem Tag ein Business', 'ein Tag'],
    ['Bau mir ein Business', ''],
  ])('hears how much time you gave: %s', (said, days) => expect(missionRequest(said)?.days).toBe(days));

  it('keeps the budget sensible', () => {
    expect(missionRequest('Bau mir ein Business mit 3 Euro')?.budget).toBe(50);
    expect(missionRequest('Bau mir ein Business mit 9999999 Euro')?.budget).toBe(100_000);
  });
});

describe('the sums', () => {
  const plan = templateFor('');
  test('add up from price to margin', () => {
    const n = numbers(plan);
    expect(n.margin).toBeCloseTo(plan.price - n.vat - plan.cost - plan.shipping - n.fee, 2);
    expect(n.margin).toBeGreaterThan(0);
    expect(n.afterAds).toBeCloseTo(n.margin - plan.adCost, 2);
    expect(n.breakEven).toBe(Math.ceil(100 / n.margin));
  });
  test('a loss has no break-even', () => expect(numbers({ ...plan, cost: plan.price }).breakEven).toBeNull());
  test.each([500, 333, 1000])('spend exactly the budget of %i €', (b) => {
    expect(budgetPlan(b).reduce((sum, x) => sum + x.amount, 0)).toBe(b);
  });
  test('money looks German', () => expect(money(1234.5)).toBe('1.234,50 €'));
});

describe('parsePlan', () => {
  const good = { ...templateFor(''), brand: 'Glanzwerk', price: 39.9, cost: 9 };
  it('reads an answer with words and a code fence around it', () => {
    expect(parsePlan(`Klar:\n\`\`\`json\n${JSON.stringify(good)}\n\`\`\`\nViel Erfolg!`)?.brand).toBe('Glanzwerk');
  });
  it('fills what is missing or odd from the template', () => {
    const p = parsePlan(JSON.stringify({ ...good, hooks: 'x', price: 'viel', products: [{ name: 'A', price: 5 }] }));
    expect(p?.hooks.length).toBeGreaterThan(3);
    expect(p?.price).toBe(templateFor('').price);
    expect(p?.products).toHaveLength(3);
  });
  it('refuses what is no plan', () => {
    for (const bad of ['', 'Das kann ich nicht.', '{"brand": ', '[]', '{}']) expect(parsePlan(bad)).toBeNull();
  });
  it('keeps an endless name short', () => expect(parsePlan(JSON.stringify({ ...good, brand: 'x'.repeat(500) }))!.brand.length).toBeLessThanOrEqual(18));
});

test('an idea shapes the template', () => {
  expect(templateFor('Kerzen').idea).toBe('Kerzen');
  expect(templateFor('Kerzen').brand).not.toBe(templateFor('').brand);
});

test('domains are plain ASCII', () => {
  expect(domainNames('Glüh & Co')).toEqual(['glueh-co.de', 'glueh-co.com', 'glueh-co.shop']);
  expect(domainNames('光')).toEqual([]);
});

test('the shop page never runs what a name contains', () => {
  const html = shopPage({ ...templateFor(''), brand: '<script>x</script>', headline: ['"><img src=x onerror=1>', 'b'] });
  expect(html).not.toMatch(/<script|<img/);
  expect(html).toContain('&lt;script&gt;');
  expect(html).toMatch(/Entwurf/);
});

test('the plan you share says that nothing has been bought', () => {
  expect(planText(templateFor(''), 500)).toMatch(/noch nichts (gekauft|angemeldet)/i);
});
