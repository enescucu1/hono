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

import { type Slice } from '../service/rezept-service.mts';

// Antwort bei der Suche (wie beim Dozenten): die Rezepte der Seite und Angaben zur Pagination
export type Page<T> = {
    readonly content: T[];
    readonly page: {
        readonly size: number;
        // Seitennummer ab 0 (die Query-Parameter "page" zaehlen ab 1)
        readonly number: number;
        readonly totalElements: number;
        readonly totalPages: number;
    };
};

export const createPage = <T,>(slice: Slice<T>, page: number, size: number): Page<T> => {
    const { content, totalElements } = slice;
    return {
        content,
        page: {
            size,
            number: page - 1,
            totalElements,
            totalPages: Math.ceil(totalElements / size),
        },
    };
};
