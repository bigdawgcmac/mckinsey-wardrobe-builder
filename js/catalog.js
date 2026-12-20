/* Wardrobe Builder catalog: colours, garment types and the rules the random outfit generator uses.
   Edit this file to add colours or garments; product picks live in recs.js. */
(function (global) {
  'use strict';

  const COLORS = {
    // neutrals and cloth colours
    navy: { name: 'Navy', hex: '#1f2b45' },
    charcoal: { name: 'Charcoal', hex: '#3b3e44' },
    'mid-gray': { name: 'Mid gray', hex: '#7c8087' },
    'light-gray': { name: 'Light gray', hex: '#b6b9be' },
    'heather-gray': { name: 'Heather gray', hex: '#9da1a6', pat: { type: 'heather' } },
    black: { name: 'Black', hex: '#1e1e21' },
    white: { name: 'White', hex: '#f7f7f4' },
    'off-white': { name: 'Off-white', hex: '#ece6d6' },
    oatmeal: { name: 'Oatmeal', hex: '#d6c9b0', pat: { type: 'heather' } },
    camel: { name: 'Camel', hex: '#b88a5b' },
    khaki: { name: 'Khaki', hex: '#c6b089' },
    stone: { name: 'Stone', hex: '#d8cdb5' },
    tan: { name: 'Tan', hex: '#a98a62' },
    olive: { name: 'Olive', hex: '#5e6242' },
    sage: { name: 'Sage', hex: '#6f7354' },
    forest: { name: 'Forest green', hex: '#2f4b3b' },
    burgundy: { name: 'Burgundy', hex: '#6a2533' },
    chocolate: { name: 'Chocolate', hex: '#4e3424' },
    rustic: { name: 'Rustic brown', hex: '#6b4b30' },
    'light-blue': { name: 'Light blue', hex: '#c2d7ed' },
    pink: { name: 'Pink', hex: '#f0cdd0' },
    'blue-stripe': { name: 'Blue stripe', hex: '#f7f7f4', pat: { type: 'stripe', c2: '#86a9d6' } },
    'blue-gingham': { name: 'Blue gingham', hex: '#f7f7f4', pat: { type: 'gingham', c2: '#6f96cf' } },
    indigo: { name: 'Dark indigo', hex: '#26324c', pat: { type: 'denim' } },
    rinse: { name: 'Rinse', hex: '#1c2234', pat: { type: 'denim' } },
    'black-denim': { name: 'Black', hex: '#232326', pat: { type: 'denim' } },
    // patterned tailoring
    'gray-glen': { name: 'Gray glen check', hex: '#8d9095', pat: { type: 'glen', c2: '#4b4e54' } },
    'brown-herringbone': { name: 'Brown herringbone', hex: '#7c6651', pat: { type: 'herringbone', c2: '#4b392a' } },
    'navy-windowpane': { name: 'Navy windowpane', hex: '#26334f', pat: { type: 'check', c2: '#7f97c6' } },
    'olive-tweed': { name: 'Olive tweed', hex: '#6c6b4b', pat: { type: 'tweed', c2: '#3d3c27' } },
    'gray-plaid': { name: 'Gray plaid', hex: '#5d6168', pat: { type: 'glen', c2: '#2f3238' } },
    // leathers
    'dark-brown': { name: 'Dark brown', hex: '#4a2e1d' },
    brown: { name: 'Brown', hex: '#6f452a' },
    cognac: { name: 'Cognac', hex: '#9c5b2e' },
    oxblood: { name: 'Oxblood', hex: '#5a1f26' },
    bourbon: { name: 'Bourbon', hex: '#7a4a27' },
    'tobacco-suede': { name: 'Tobacco suede', hex: '#7b5638', pat: { type: 'suede' } },
    // sneakers
    'sneaker-white': { name: 'White', hex: '#f6f5f0', sole: '#f6f5f0' },
    'sneaker-white-navy': { name: 'White / navy', hex: '#f6f5f0', sole: '#f6f5f0', accent: '#1f2b45' },
    'sneaker-off-white': { name: 'Off-white', hex: '#ece5d4', sole: '#e9e2d0', accent: '#c4ab84' },
    'sneaker-black': { name: 'Black', hex: '#222225', sole: '#222225', lace: '#3a3a3e' },
    'ds-white': { name: 'White', hex: '#f4f2ec', sole: '#f4f2ec' },
    'ds-navy': { name: 'Navy', hex: '#24304a', sole: '#f4f2ec' },
    'ds-brown': { name: 'Brown', hex: '#6f452a', sole: '#f4f2ec' },
    'ds-black': { name: 'Black', hex: '#222225', sole: '#2a2a2c' }
  };

  // codes: client = client formal, biz = business casual, smart = smart casual / Friday, golf = golf / offsite
  const GARMENTS = [
    // shoes
    { id: 'oxford', cat: 'shoes', name: 'Oxford dress shoes', blurb: 'Cap-toe oxfords for suits and client days.', colors: ['dark-brown', 'black', 'oxblood'], codes: ['client', 'biz'] },
    { id: 'loafer', cat: 'shoes', name: 'Penny loafers', blurb: 'Dress up chinos or dress down a suit.', colors: ['dark-brown', 'oxblood', 'black', 'tobacco-suede'], codes: ['client', 'biz', 'smart'] },
    { id: 'chelsea', cat: 'shoes', name: 'Chelsea boots', blurb: 'Sleek fall/winter boot that works with slacks or denim.', colors: ['dark-brown', 'tobacco-suede', 'black', 'cognac'], codes: ['client', 'biz', 'smart'], sole: '#2b1d14' },
    { id: 'dress-sneaker', cat: 'shoes', name: 'Dress sneakers', blurb: 'Leather hybrid sneakers (Cole Haan style) for team-room days.', colors: ['ds-white', 'ds-navy', 'ds-brown', 'ds-black'], codes: ['biz', 'smart'] },
    { id: 'leather-sneaker', cat: 'shoes', name: 'Leather sneakers', blurb: 'Minimal premium sneakers (Veja, Oliver Cabell) for Fridays and travel.', colors: ['sneaker-white', 'sneaker-white-navy', 'sneaker-off-white', 'sneaker-black'], codes: ['smart', 'golf'] },
    { id: 'western-boot', cat: 'shoes', name: 'Western boots', blurb: 'Tecovas-style boots for casual Fridays and evenings out.', colors: ['bourbon', 'dark-brown', 'black'], codes: ['smart'] },
    // pants
    { id: 'slacks', cat: 'pants', name: 'Dress slacks', blurb: 'Wool trousers; also the bottom half of a suit.', colors: ['charcoal', 'mid-gray', 'navy', 'light-gray', 'tan'], codes: ['client', 'biz'] },
    { id: 'chinos', cat: 'pants', name: 'Chinos', blurb: 'The business-casual workhorse.', colors: ['khaki', 'stone', 'navy', 'olive', 'light-gray'], codes: ['biz', 'smart'] },
    { id: 'cords', cat: 'pants', name: 'Corduroys', blurb: 'Fall and winter texture; pairs with sweaters and boots.', colors: ['camel', 'olive', 'navy', 'chocolate', 'burgundy'], codes: ['biz', 'smart'], pat: 'cord' },
    { id: 'perf-5pocket', cat: 'pants', name: 'Performance 5-pocket pants', blurb: 'Stretchy golf/travel pants (Lululemon ABC, Peter Millar eb66).', colors: ['navy', 'khaki', 'mid-gray', 'black', 'olive'], codes: ['biz', 'smart', 'golf'] },
    { id: 'denim', cat: 'pants', name: 'Dark denim', blurb: 'Dark, clean jeans for casual Fridays.', colors: ['indigo', 'rinse', 'black-denim'], codes: ['smart'] },
    // shirts
    { id: 'dress-shirt', cat: 'shirt', name: 'Dress shirt', blurb: 'Spread-collar, ideally non-iron for travel weeks.', colors: ['white', 'light-blue', 'blue-stripe', 'blue-gingham', 'pink'], codes: ['client', 'biz'] },
    { id: 'ocbd', cat: 'shirt', name: 'Oxford button-down', blurb: 'Button-down collar oxford; dresses up or down.', colors: ['white', 'light-blue', 'blue-stripe', 'blue-gingham', 'pink'], codes: ['client', 'biz', 'smart'] },
    { id: 'ls-polo', cat: 'shirt', name: 'Long-sleeve polo', blurb: 'Knit collared shirt; great under a blazer or quarter-zip.', colors: ['navy', 'white', 'heather-gray', 'forest', 'black', 'light-blue'], codes: ['biz', 'smart', 'golf'] },
    { id: 'polo', cat: 'shirt', name: 'Short-sleeve polo', blurb: 'Summer Fridays, offsites and golf.', colors: ['navy', 'white', 'light-blue', 'heather-gray', 'forest', 'pink'], codes: ['smart', 'golf'] },
    // layers
    { id: 'crewneck', cat: 'layer', name: 'Crewneck sweater', blurb: 'Merino or cashmere over a collared shirt.', colors: ['navy', 'charcoal', 'oatmeal', 'camel', 'forest', 'burgundy', 'light-gray'], codes: ['biz', 'smart'] },
    { id: 'vneck', cat: 'layer', name: 'V-neck sweater', blurb: 'Sits flat under a blazer.', colors: ['navy', 'charcoal', 'oatmeal', 'camel', 'burgundy', 'light-gray'], codes: ['client', 'biz'] },
    { id: 'quarter-zip', cat: 'layer', name: 'Quarter-zip', blurb: 'The consultant uniform: Peter Millar, Vineyard Vines Shep.', colors: ['navy', 'charcoal', 'heather-gray', 'forest', 'black', 'oatmeal'], codes: ['biz', 'smart', 'golf'] },
    { id: 'vest', cat: 'layer', name: 'Quilted vest', blurb: 'Light warmth over a button-down or quarter-zip.', colors: ['navy', 'black', 'olive', 'charcoal'], codes: ['biz', 'smart', 'golf'] },
    // tailoring
    { id: 'suit', cat: 'jacket', name: 'Suit', blurb: 'Navy or charcoal two-piece; wearing it adds matching trousers.', colors: ['navy', 'charcoal', 'mid-gray'], codes: ['client'] },
    { id: 'blazer', cat: 'jacket', name: 'Blazer', blurb: 'Solid jacket that pairs with gray slacks or chinos.', colors: ['navy', 'charcoal', 'olive', 'tan'], codes: ['client', 'biz', 'smart'] },
    { id: 'sport-coat', cat: 'jacket', name: 'Sport coat', blurb: 'Patterned jacket for business-casual days.', colors: ['gray-glen', 'brown-herringbone', 'navy-windowpane', 'olive-tweed'], codes: ['biz', 'smart'] },
    // outerwear
    { id: 'topcoat', cat: 'coat', name: 'Wool topcoat', blurb: 'Knee-length overcoat for suits and winter client sites.', colors: ['camel', 'charcoal', 'navy', 'black'], codes: ['client', 'biz'] },
    { id: 'car-coat', cat: 'coat', name: 'Car coat', blurb: 'Thigh-length wool coat, like the Johnston & Murphy Upton.', colors: ['navy', 'charcoal', 'black', 'gray-plaid'], codes: ['client', 'biz', 'smart'] },
    { id: 'quilted', cat: 'coat', name: 'Quilted jacket', blurb: 'Barbour Liddesdale-style diamond quilt with cord collar.', colors: ['navy', 'olive', 'black'], codes: ['biz', 'smart', 'golf'] },
    { id: 'waxed', cat: 'coat', name: 'Waxed jacket', blurb: 'Barbour Bedale-style waxed cotton for rain and weekends.', colors: ['sage', 'navy', 'rustic'], codes: ['smart'] },
    { id: 'trench', cat: 'coat', name: 'Trench / raincoat', blurb: 'Belted raincoat over tailoring.', colors: ['khaki', 'navy', 'olive'], codes: ['client', 'biz'] },
    { id: 'puffer', cat: 'coat', name: 'Puffer jacket', blurb: 'Down jacket for cold commutes and offsites.', colors: ['black', 'navy', 'olive'], codes: ['smart', 'golf'] },
    // belt
    { id: 'belt', cat: 'belt', name: 'Leather belt', blurb: 'Match the leather to your shoes.', colors: ['dark-brown', 'brown', 'tan', 'black'], codes: ['client', 'biz', 'smart', 'golf'] }
  ];

  const CATS = [
    { key: 'shoes', label: 'Shoes', slot: 'Shoes' },
    { key: 'pants', label: 'Pants', slot: 'Pants' },
    { key: 'shirt', label: 'Shirts', slot: 'Shirt' },
    { key: 'layer', label: 'Sweaters and layers', slot: 'Layer' },
    { key: 'jacket', label: 'Suits and sport coats', slot: 'Jacket' },
    { key: 'coat', label: 'Outerwear', slot: 'Outerwear' },
    { key: 'belt', label: 'Belts', slot: 'Belt' }
  ];
  const REQUIRED = ['shoes', 'pants', 'shirt'];

  const CODES = {
    any: 'Any dress code',
    client: 'Client formal',
    biz: 'Business casual',
    smart: 'Smart casual / Friday',
    golf: 'Golf / offsite'
  };

  // Belt colour that goes with a given shoe colour
  const BELT_FOR = {
    black: 'black', 'ds-black': 'black', 'sneaker-black': 'black',
    'dark-brown': 'dark-brown', oxblood: 'dark-brown', 'ds-navy': 'dark-brown', 'ds-brown': 'brown',
    brown: 'brown', bourbon: 'brown', 'tobacco-suede': 'brown',
    cognac: 'tan', 'sneaker-white': 'brown', 'sneaker-white-navy': 'brown', 'sneaker-off-white': 'tan', 'ds-white': 'brown'
  };

  // Colours counted as "accents" by the random generator (max two per outfit)
  const ACCENTS = ['burgundy', 'forest', 'olive', 'camel', 'pink', 'tan', 'chocolate', 'sage', 'rustic', 'olive-tweed', 'brown-herringbone'];
  // Pants colours that work with black shoes
  const BLACK_SHOE_PANTS = ['charcoal', 'mid-gray', 'light-gray', 'navy', 'black', 'black-denim', 'rinse', 'indigo'];

  global.WB = { COLORS, GARMENTS, CATS, REQUIRED, CODES, BELT_FOR, ACCENTS, BLACK_SHOE_PANTS };
})(window);
