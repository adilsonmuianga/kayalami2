import {describe,it,expect} from 'vitest';
import {safeHref,maputoDate} from '@/lib/utils';
describe('public link and time boundaries',()=>{
 it('rejects executable, protocol-relative and ambiguous URLs',()=>{for(const url of ['javascript:alert(1)','//evil.invalid','/\\evil.invalid','data:text/html,<script>'])expect(safeHref(url,'/')).toBe('/');});
 it('keeps internal and ordinary contact links',()=>{expect(safeHref('/artistas')).toBe('/artistas');expect(safeHref('https://example.invalid/a')).toBe('https://example.invalid/a');expect(safeHref('mailto:associacao@example.invalid')).toBe('mailto:associacao@example.invalid');});
 it('formats across the Maputo midnight boundary',()=>{expect(maputoDate('2026-11-01T23:30:00Z',{day:'numeric',month:'numeric',year:'numeric'})).toContain('2');expect(maputoDate('2026-11-01T23:30:00Z',{hour:'2-digit',minute:'2-digit'})).toBe('01:30');});
 it('handles unknown or invalid dates without inferring an event status',()=>{expect(maputoDate(null)).toBe('Data a anunciar');expect(maputoDate('invalid')).toBe('Data a anunciar');});
});
