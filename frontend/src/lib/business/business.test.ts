import { beforeEach, describe, expect, it, test, vi } from 'vitest';
import { budgetPlan, domainNames, money, numbers, parsePlan, planText } from './plan';
import { missionRequest } from './request';
import { shopPage } from './shopPage';
import { calledName } from '../names';
import { standard } from '../slang';
import { makePlan } from './make';
import { freshIdea, templateFor, titleOf } from './templates';

const complete = vi.hoisted(() => vi.fn());
vi.mock('../complete', () => ({ complete }));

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

describe('your own idea', () => {
  it.each([
    ['Bau mir ein Business für handgemachte Kerzen aus Bienenwachs für Kinder', 'handgemachte Kerzen aus Bienenwachs für Kinder'],
    ['Meine Idee ist eine App, die Hausaufgaben erklärt. Bau mir ein Business', 'eine App, die Hausaufgaben erklärt'],
    ['Ich hab eine Business Idee: Autos waschen bei den Leuten zuhause', 'Autos waschen bei den Leuten zuhause'],
    ['Reaper, meine Geschäftsidee ist ein Foodtruck mit Döner mit 3000 Euro', 'ein Foodtruck mit Döner'],
    ['Bau mir ein Business, das Gaming Setups vermietet', 'Gaming Setups vermietet'],
    ['Bau mir ein Business: Gassi gehen für alte Leute', 'Gassi gehen für alte Leute'],
    ['Mach aus meiner Idee Nachhilfe per Video ein Business', 'Nachhilfe per Video'],
    ['Ich will Sneaker reinigen, bau mir daraus ein Business', 'Ich will Sneaker reinigen'],
    ['Ich will ein Business mit gravierten Feuerzeugen aufmachen', 'gravierten Feuerzeugen'],
    ['Ich hab 200 Euro, mach mir ein Business mit Hundekeksen und sag mir den Preis', 'Hundekeksen'],
  ])('%s', (said, idea) => expect(missionRequest(said)?.idea).toBe(idea));
  it.each([
    ['Ich hab ne Business Idee Autos waschen bei den Leuten zuhause', 'Autos waschen bei den Leuten zuhause'],
    ['Ich habe eine Geschäftsidee und zwar Autos waschen', 'Autos waschen'],
    ['Ich hab eine Idee für ein Business Hoodies bedrucken', 'Hoodies bedrucken'],
    ['Reaper meine Geschäftsidee ist eine App die Hausaufgaben erklärt', 'eine App die Hausaufgaben erklärt'],
    ['Kannst du mir ein Business für Hundekekse machen', 'Hundekekse'],
    ['Mach mal nen Business mit Kerzen', 'Kerzen'],
  ])('as it is spoken: %s', (said, idea) => expect(missionRequest(standard(calledName(said)))?.idea).toBe(idea));
  it.each(['Meine Business Idee ist nicht gut', 'Meine Idee ist super', 'Ich hab eine Business Idee für dich', 'Ich habe eine Geschäftsidee gehabt', 'Gib mir eine Business Idee für Schüler'])('stays talk: %s', (said) => expect(missionRequest(standard(calledName(said)))?.idea ?? '').toBe(''));
  it('keeps the budget apart', () => expect(missionRequest('Reaper, meine Geschäftsidee ist ein Foodtruck mit Döner mit 3000 Euro')?.budget).toBe(3000));
  it.each(['Was hältst du von meiner Business Idee: Kerzen verkaufen', 'Gib mir 5 Business Ideen', 'Gib mir eine Business Idee für Schüler', 'Ich hab eine Idee', 'Ich habe eine Business Idee', 'Meine Idee ist gut', 'Bau mir ein Business mit Drogen', 'Ich will ein Eis', 'Mach aus dem Text eine Liste', 'Ich hab eine Idee: wir gehen ins Kino', 'Ich will ein Business starten', 'Ich will ein Business aufmachen', 'Ich will ein Unternehmen gründen', 'Ich will ein Unternehmen gründen, was brauche ich dafür'])(
    'is no order: %s', (said) => expect(missionRequest(said)).toBeNull());
  it.each([['eine App, die Hausaufgaben erklärt', 'digital'], ['Autopflege vor der Haustür', 'service'], ['handgemachte Kerzen', 'product'], ['ein Foodtruck mit Döner', 'service'], ['Kopfkissen', 'product'], ['Online-Kurs für Videoschnitt', 'digital'], ['Schokolade', 'product'], ['Handgemachte Kerzen für Hochzeiten', 'product'], ['Fotograf für Hochzeiten', 'service'], ['Halter für Handys und Apps', 'product'], ['Nachhilfe per Video', 'service']] as const)('%s is a %s', (idea, kind) => {
    const plan = templateFor(idea);
    expect(plan.kind).toBe(kind);
    expect(plan.shipping > 0).toBe(kind === 'product');
    expect(numbers(plan).afterAds).toBeGreaterThan(0);
  });
  it('gives different ideas different businesses', () => {
    const plans = ['eine App, die Hausaufgaben erklärt', 'Autos waschen bei den Leuten zuhause', 'handgemachte Kerzen', 'Hundekekse'].map((x) => templateFor(x));
    expect(new Set(plans.map((p) => p.brand)).size).toBe(4);
    expect(plans[0].idea).toBe('App, die Hausaufgaben erklärt');
    for (const p of plans) expect(shopPage(p)).toContain(p.brand);
  });
  it('names it after the thing itself', () => {
    expect(templateFor('Autopflege: Du kommst zum Kunden')).toMatchObject({ idea: 'Autopflege', brand: expect.stringMatching(/^AUT/) });
    expect(templateFor('Autos waschen bei den Leuten zuhause').brand).toMatch(/^AUT/);
    expect(templateFor('eine App, die Hausaufgaben erklärt').brand).toMatch(/^HAUS/);
  });
  it('no app has a supplier', () => expect(planText(templateFor('eine App für Vokabeln'), 500)).not.toMatch(/Lieferant|Versand|Einkauf/));
  it('brings a new one each time you name none', () => {
    const lately = [0, 0, 0, 0].reduce<string[]>((seen) => [...seen, titleOf(freshIdea(seen, 0))], []);
    expect(new Set(lately).size).toBe(4);
  });
  it('takes an answer that was cut off', () => {
    const cut = '{"kind":"digital","idea":"Vokabel-App","brand":"WORTY","slogan":"Lern leicht","price":4.9,"products":[{"name":"Abo","price":4.9},{"name":"Fam';
    expect(parsePlan(cut, 'eine App für Vokabeln')).toMatchObject({ kind: 'digital', idea: 'Vokabel-App', brand: 'WORTY', price: 4.9, products: [{ name: 'Abo' }, {}, {}] });
    expect(parsePlan('{"kind":"digital","id', 'x')).toBeNull();
  });
});

describe('makePlan', () => {
  const given = { budget: 500, days: '', idea: 'eine App für Vokabeln' };
  beforeEach(() => {
    const kept = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) });
    complete.mockReset();
  });
  it('tells the AI to stay with your idea', async () => {
    complete.mockResolvedValue(null);
    const made = await makePlan(given, new AbortController().signal);
    expect(JSON.stringify(complete.mock.calls[0][0])).toContain('Meine Idee: eine App für Vokabeln');
    expect(made).toMatchObject({ byAi: false, plan: { kind: 'digital', idea: 'App für Vokabeln' } });
  });
  it('takes what is there when time runs out', async () => {
    const stop = new AbortController();
    complete.mockImplementation((_m, _s, _t, _r, watch) => (watch('{"kind":"digital","idea":"Vokabel-App","brand":"WORTY","pi'), new Promise(() => undefined)));
    const made = makePlan(given, stop.signal);
    stop.abort();
    expect(await made).toMatchObject({ byAi: true, plan: { brand: 'WORTY' } });
  });
  it('never builds the same one twice in a row', async () => {
    complete.mockResolvedValue(null);
    const first = await makePlan({ ...given, idea: '' }, new AbortController().signal);
    const second = await makePlan({ ...given, idea: '' }, new AbortController().signal);
    expect(second.plan.idea).not.toBe(first.plan.idea);
  });
});
