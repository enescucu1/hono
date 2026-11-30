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
import { parseVersion } from '../../../src/rezept/router/etag.mts';

describe('parseVersion', () => {
    test.each([
        ['"0"', 0],
        ['"12"', 12],
        ['W/"3"', 3],
    ])('%s ergibt die Version %d', (header, version) => {
        expect.assertions(1);

        expect(parseVersion(header)).toBe(version);
    });

    test.each([undefined, '', '0', '"abc"', '"-1"', '"1.5"', 'W/1', '"1" '])(
        '%s ergibt undefined',
        (header) => {
            expect.assertions(1);

            expect(parseVersion(header)).toBeUndefined();
        },
    );
});
