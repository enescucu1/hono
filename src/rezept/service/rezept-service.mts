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
// along with this program. If not, see <http://www.gnu.org/licenses/>.

import { and, count, eq, ilike } from 'drizzle-orm';
import { rezeptTable, schwierigkeitsgrad, titelTable } from '../../db/schema.mts';
import { db } from '../../config/db.mts';

type Schwierigkeit = (typeof schwierigkeitsgrad.enumValues)[number];

export type Suchkriterien = Readonly<{
    titel?: string | undefined;
    schwierigkeit?: Schwierigkeit | undefined;
    vegetarisch?: boolean | undefined;
    // Seitennummer ab 1
    page: number;
    // Anzahl der Rezepte pro Seite
    size: number;
}>;

// Ausschnitt aus den Treffern: die Rezepte der Seite und die Anzahl aller Treffer
export type Slice<T> = Readonly<{
    content: T[];
    totalElements: number;
}>;

// Suche mit der Rezept-ID, einschliesslich Titel (1:1) und Zutaten (1:n)
// Resultat: das gefundene Rezept oder undefined
export const findById = async (id: number) =>
    await db.query.rezeptTable.findFirst({
        where: { id },
        with: { titel: true, zutaten: true },
    });

// Suche mit Suchkriterien und Pagination, jeweils mit dem Titel (1:1)
// Nur vorhandene Kriterien kommen in den Filter, weil Drizzle bei "exactOptionalPropertyTypes" kein undefined akzeptiert
// Resultat: die Rezepte der Seite (ggf. leer) und die Anzahl aller Treffer fuer die Suchkriterien
export const find = async ({ titel, schwierigkeit, vegetarisch, page, size }: Suchkriterien) => {
    const content = await db.query.rezeptTable.findMany({
        where: {
            ...(schwierigkeit === undefined ? {} : { schwierigkeit }),
            ...(vegetarisch === undefined ? {} : { vegetarisch }),
            ...(titel === undefined ? {} : { titel: { titel: { ilike: `%${titel}%` } } }),
        },
        with: { titel: true },
        orderBy: { id: 'asc' },
        limit: size,
        offset: (page - 1) * size,
    });

    // Anzahl aller Treffer (ohne Pagination) mit denselben Kriterien, fuer totalElements
    const [gesamt] = await db
        .select({ anzahl: count() })
        .from(rezeptTable)
        .innerJoin(titelTable, eq(rezeptTable.id, titelTable.rezeptId))
        .where(
            and(
                schwierigkeit === undefined
                    ? undefined
                    : eq(rezeptTable.schwierigkeit, schwierigkeit),
                vegetarisch === undefined ? undefined : eq(rezeptTable.vegetarisch, vegetarisch),
                titel === undefined ? undefined : ilike(titelTable.titel, `%${titel}%`),
            ),
        );
    const slice: Slice<(typeof content)[number]> = { content, totalElements: gesamt?.anzahl ?? 0 };
    return slice;
};

// Zutaten (1:n) eines Rezepts, z.B. fuer GraphQL, wenn das Rezept ohne Zutaten gesucht wurde
export const findZutaten = async (rezeptId: number) =>
    await db.query.zutatTable.findMany({ where: { rezeptId }, orderBy: { id: 'asc' } });

// Gibt es schon ein Rezept mit dieser Rezeptnummer?
export const existsRezeptnummer = async (rezeptnummer: string) =>
    (await db.query.rezeptTable.findFirst({ columns: { id: true }, where: { rezeptnummer } })) !==
    undefined;
