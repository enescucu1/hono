// Copyright (C) 2026 - present Juergen Zimmermann, Hochschule Karlsruhe
//
// This program is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with this program. If not, see <https://www.gnu.org/licenses/>.

import { describe, expect, test } from 'vitest';
import {
    geaendertesRezeptSchema,
    neuesRezeptSchema,
} from '../../../src/rezept/validation/rezept-validation.mts';

const gueltig = {
    rezeptnummer: 'RZ-443',
    bewertung: 4,
    schwierigkeit: 'MITTEL',
    kosten: 12.5,
    zubereitungszeit: 40,
    vegetarisch: true,
    datum: '2026-03-01',
    quelle: 'https://beispiel.de/rezept',
    schlagwoerter: ['SUPPE'],
    titel: { titel: 'Kuerbissuppe', untertitel: 'Mit Ingwer' },
    zutaten: [{ bezeichnung: 'Kuerbis', menge: 800, einheit: 'g' }],
};

describe('neuesRezeptSchema', () => {
    test('gueltiges Rezept', () => {
        expect.assertions(1);

        expect(neuesRezeptSchema.safeParse(gueltig).success).toBe(true);
    });

    test('Pflichtfelder genuegen, vegetarisch ist standardmaessig false', () => {
        expect.assertions(2);

        const result = neuesRezeptSchema.safeParse({
            rezeptnummer: 'RZ-1000',
            bewertung: 0,
            kosten: 0,
            zubereitungszeit: 1,
            titel: { titel: 'Wasser' },
            zutaten: [{ bezeichnung: 'Wasser', menge: 1, einheit: 'l' }],
        });

        expect(result.success).toBe(true);
        expect(result.data?.vegetarisch).toBe(false);
    });

    test.each([
        ['Rezeptnummer im falschen Format', { rezeptnummer: 'R-1' }],
        ['Bewertung 6', { bewertung: 6 }],
        ['Bewertung nicht ganzzahlig', { bewertung: 3.5 }],
        ['negative Kosten', { kosten: -1 }],
        ['Zubereitungszeit 0', { zubereitungszeit: 0 }],
        ['Schwierigkeit XXX', { schwierigkeit: 'XXX' }],
        ['Datum kein ISO-Datum', { datum: '1.3.2026' }],
        ['Quelle keine URL', { quelle: 'keine-url' }],
        ['leerer Titel', { titel: { titel: '' } }],
        ['keine Zutaten', { zutaten: [] }],
        ['Zutat mit Menge 0', { zutaten: [{ bezeichnung: 'Salz', menge: 0, einheit: 'g' }] }],
        ['unbekannte Property', { unbekannt: 1 }],
    ])('%s wird abgelehnt', (_beschreibung, abweichung) => {
        expect.assertions(1);

        expect(neuesRezeptSchema.safeParse({ ...gueltig, ...abweichung }).success).toBe(false);
    });
});

describe('geaendertesRezeptSchema', () => {
    test('ohne Rezeptnummer ist es gueltig', () => {
        expect.assertions(1);

        const { rezeptnummer: _rezeptnummer, ...ohneNummer } = gueltig;

        expect(geaendertesRezeptSchema.safeParse(ohneNummer).success).toBe(true);
    });

    test('die Rezeptnummer kann nicht geaendert werden', () => {
        expect.assertions(1);

        expect(geaendertesRezeptSchema.safeParse(gueltig).success).toBe(false);
    });
});
