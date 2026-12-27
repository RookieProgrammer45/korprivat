//
// The contact page's Stockholm button must show the same school count as
// /locations/se/stockholm. A national instructor total is a different number
// and made that button claim hundreds of Stockholm schools.
import 'server-only';

import { publicSchoolsForLocation } from '@/lib/discovery/public-listing';
import { resolveLocation } from '@/lib/seo/catalogue-locations';

export async function stockholmListedSchoolCount(): Promise<number> {
  const location = resolveLocation('se', 'stockholm');
  if (!location) return 0;
  const schools = await publicSchoolsForLocation(location);
  return schools.length;
}
