/**
 * Saved countries, behind the "80+ countries" on the homepage, most common first.
 *
 * The live list comes from the Acuity booking form (src/lib/member-countries.ts)
 * and refreshes about once a day. This saved list shows only when Acuity can't
 * be read. Codes are two-letter country codes; each has a round flag at
 * public/brand/flags/<code>.svg.
 *
 * Saved from Acuity on 27 December 2026.
 */
export const savedMemberCountries =
  'US GB DE ES IT MX IE BE NL RO FR AT BR EC SE CH IN CA HU PH TR UA CO DK PL PT AU HR VE BG FI GR AR CL IR PR ZA CY PE PY RS RU SV AL CR CZ DO EG HN KZ LB LU MK NO NZ PA SK AE BO BS BY CN DZ EE GT IL IQ IS JP KG KW LV LY MD MT MY NG NP OM PK SA SG SI SY'.split(
    ' '
  )
