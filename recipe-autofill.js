/* Chef Amit's Kitchen - no-cost, offline recipe draft helper.
 * Uses a matching recipe already in the user's collection where possible;
 * otherwise generates a reviewable cooking draft with transparent estimates.
 * No account, remote endpoint, third-party API or secret key is used.
 */
(function () {
  'use strict';

  const dictionary = [
    [/\b(chicken|murgh|murga)\b/, 'chicken', '350 g chicken pieces', 'non-veg'],
    [/\b(mutton|lamb|gosht)\b/, 'mutton', '350 g mutton pieces', 'non-veg'],
    [/\b(beef|pork|bacon|ham|sausage)\b/, 'meat', '350 g meat (choose the cut for this dish)', 'non-veg'],
    [/\b(fish|salmon|tuna|machli)\b/, 'fish', '300 g fish fillets', 'non-veg'],
    [/\b(prawn|prawns|shrimp|jhinga)\b/, 'prawns', '300 g cleaned prawns', 'non-veg'],
    [/\b(egg|eggs|anda|omelette|omelet|bhurji)\b/, 'eggs', '4 eggs', 'non-veg'],
    [/\b(paneer|cottage cheese)\b/, 'paneer', '250 g paneer cubes', 'veg'],
    [/\b(tofu)\b/, 'tofu', '250 g tofu cubes', 'veg'],
    [/\b(soya|soy|soya chaap|chaap)\b/, 'soya chaap', '250 g soya chaap', 'veg'],
    [/\b(keema|mince)\b/, 'mince', '300 g minced ingredient (check whether meat or soya)', null],
    [/\b(mushroom)\b/, 'mushrooms', '250 g sliced mushrooms', 'veg'],
    [/\b(potato|aloo|alu)\b/, 'potatoes', '300 g diced potatoes', 'veg'],
    [/\b(gobi|cauliflower)\b/, 'cauliflower', '300 g cauliflower florets', 'veg'],
    [/\b(broccoli)\b/, 'broccoli', '300 g broccoli florets', 'veg'],
    [/\b(palak|spinach|saag)\b/, 'spinach', '250 g washed spinach', 'veg'],
    [/\b(methi|fenugreek)\b/, 'fenugreek leaves', '1.5 cups chopped fenugreek leaves', 'veg'],
    [/\b(matar|peas)\b/, 'green peas', '1 cup green peas', 'veg'],
    [/\b(chana|chole|chickpea)\b/, 'chickpeas', '1.5 cups boiled chickpeas', 'veg'],
    [/\b(rajma|kidney bean)\b/, 'kidney beans', '1.5 cups boiled kidney beans', 'veg'],
    [/\b(bhindi|okra)\b/, 'okra', '300 g sliced okra', 'veg'],
    [/\b(baingan|brinjal|eggplant|aubergine)\b/, 'eggplant', '300 g chopped eggplant', 'veg'],
    [/\b(corn|makai|sweetcorn)\b/, 'sweet corn', '1.5 cups sweet corn', 'veg'],
    [/\b(carrot|gajar)\b/, 'carrots', '2 chopped carrots', 'veg'],
    [/\b(cabbage|patta gobi)\b/, 'cabbage', '2 cups chopped cabbage', 'veg'],
    [/\b(tomato|tamatar)\b/, 'tomatoes', '3 chopped tomatoes', 'veg'],
    [/\b(lauki|bottle gourd)\b/, 'bottle gourd', '300 g diced bottle gourd', 'veg'],
    [/\b(karela|bitter gourd)\b/, 'bitter gourd', '250 g sliced bitter gourd', 'veg'],
    [/\b(mix veg|mixed veg|vegetable|sabzi)\b/, 'mixed vegetables', '300 g mixed chopped vegetables', 'veg'],
    [/\b(mango|aam)\b/, 'mango', '1 cup chopped ripe mango', 'veg'],
    [/\b(banana|kela)\b/, 'banana', '2 ripe bananas', 'veg'],
    [/\b(strawberry|berry)\b/, 'strawberries', '1 cup strawberries', 'veg'],
    [/\b(chocolate|cocoa)\b/, 'cocoa', '3 tbsp cocoa powder', 'veg'],
    [/\b(apple|seb)\b/, 'apple', '2 chopped apples', 'veg']
  ];

  const normalized = s => String(s || '').toLowerCase()
    .replace(/[\u2019\u2018]/g, "'").replace(/[^a-z0-9\u0900-\u097f]+/g, ' ')
    .replace(/\s+/g, ' ').trim();
  const matches = (name, re) => re.test(name);
  const uniq = arr => Array.from(new Set(arr.filter(Boolean)));

  const nutritionByType = {
    baked: { kcal: 330, protein: 6, carbs: 49, fat: 13, time: 45, category: 'Desserts' },
    kheer: { kcal: 260, protein: 7, carbs: 40, fat: 9, time: 35, category: 'Desserts' },
    drink: { kcal: 140, protein: 4, carbs: 26, fat: 2, time: 8, category: 'Cocktail/mocktail/beverages' },
    tea: { kcal: 45, protein: 1, carbs: 8, fat: 1, time: 10, category: 'Cocktail/mocktail/beverages' },
    soup: { kcal: 130, protein: 5, carbs: 14, fat: 6, time: 25, category: 'Soups' },
    rice: { kcal: 385, protein: 9, carbs: 65, fat: 10, time: 40, category: 'Rice & noodles' },
    noodles: { kcal: 390, protein: 12, carbs: 58, fat: 12, time: 25, category: 'Rice & noodles' },
    paratha: { kcal: 320, protein: 8, carbs: 42, fat: 12, time: 30, category: 'Main course' },
    bread: { kcal: 310, protein: 10, carbs: 37, fat: 13, time: 20, category: 'Appetizers' },
    dessert: { kcal: 320, protein: 6, carbs: 45, fat: 13, time: 30, category: 'Desserts' },
    salad: { kcal: 135, protein: 5, carbs: 14, fat: 6, time: 12, category: 'Appetizers' },
    starter: { kcal: 265, protein: 13, carbs: 15, fat: 17, time: 30, category: 'Starters' },
    dal: { kcal: 260, protein: 12, carbs: 32, fat: 8, time: 35, category: 'Main course' },
    dosa: { kcal: 275, protein: 7, carbs: 46, fat: 8, time: 25, category: 'Appetizers' },
    curry: { kcal: 330, protein: 11, carbs: 22, fat: 21, time: 35, category: 'Main course' },
    dry: { kcal: 235, protein: 7, carbs: 23, fat: 13, time: 25, category: 'Main course' }
  };

  function findType(name) {
    if (matches(name, /\b(chai|tea|coffee)\b/)) return 'tea';
    if (matches(name, /\b(shake|smoothie|juice|lassi|mocktail|cooler|lemonade|sharbat|drink|milkshake)\b/)) return 'drink';
    if (matches(name, /\b(soup|shorba|broth)\b/)) return 'soup';
    if (matches(name, /\b(biryani|pulao|pulav|rice|khichdi|risotto)\b/)) return 'rice';
    if (matches(name, /\b(pasta|noodle|noodles|spaghetti|macaroni|chowmein|chow mein)\b/)) return 'noodles';
    if (matches(name, /\b(paratha|parantha|kulcha|naan|roti|chapati|poori|puri)\b/)) return 'paratha';
    if (matches(name, /\b(sandwich|burger|wrap|roll|pizza|toast)\b/)) return 'bread';
    if (matches(name, /\b(cake|cookie|cookies|brownie|muffin)\b/)) return 'baked';
    if (matches(name, /\b(kheer|payasam|phirni)\b/)) return 'kheer';
    if (matches(name, /\b(halwa|barfi|burfi|laddu|ladoo|mousse|pudding|ice cream|icecream|custard|rabri|gulab jamun|jalebi|pancake)\b/)) return 'dessert';
    if (matches(name, /\b(salad|chaat|raita|salsa|dip|chutney|pickle)\b/)) return 'salad';
    if (matches(name, /\b(tikka|kebab|kabob|pakora|pakoda|cutlet|fritter|manchurian|chilli|chili|fries|spring roll|popcorn|tandoori|65)\b/)) return 'starter';
    if (matches(name, /\b(dal|daal|dahl|sambar|sambhar)\b/)) return 'dal';
    if (matches(name, /\b(dosa|idli|uttapam|upma|poha)\b/)) return 'dosa';
    if (matches(name, /\b(masala|curry|gravy|butter|makhani|korma|shahi|do pyaza|lababdar|saag|palak|malai|vindaloo|rogan josh|bhuna)\b/)) return 'curry';
    return 'dry';
  }

  function createDraft(title, recipes = []) {
    const rawTitle = String(title || '').trim();
    const n = normalized(rawTitle);
    if (!n || n.length < 3) return null;

    const existing = recipes.find(r => normalized(r.title) === n && Array.isArray(r.ingredients) && r.ingredients.length && Array.isArray(r.steps) && r.steps.length);
    if (existing) {
      return {
        category: existing.category || 'Main course',
        dietType: existing.dietType || (existing.isVeg === false ? 'non-veg' : 'veg'),
        time: existing.time || 30, servings: existing.servings || 2,
        kcal: existing.kcal || 0, protein: existing.protein || 0,
        carbs: existing.carbs || 0, fat: existing.fat || 0,
        ingredients: existing.ingredients.slice(), steps: existing.steps.slice(),
        source: 'saved',
        message: 'Recipe found in your collection. Fields filled automatically; review before saving.'
      };
    }

    const type = findType(n);
    const base = nutritionByType[type];
    const found = dictionary.filter(([re]) => matches(n, re));
    const main = found.length ? found[0] : null;
    const core = main ? main[1] : 'your main ingredient';
    const mainIngredient = main ? main[2] : `250 g main ingredient for ${rawTitle} (please specify)`;
    const additionalNamedIngredients = found.slice(1).map(item => item[2]);
    const nonVeg = found.some(a => a[3] === 'non-veg');
    const nutrition = Object.assign({}, base);
    if (nonVeg) { nutrition.protein += 19; nutrition.kcal += 110; }
    if (matches(n, /\b(paneer|butter|cream|cheese|ghee)\b/)) { nutrition.kcal += 60; nutrition.fat += 6; }
    let ingredients = [], steps = [];
    const spices = ['1/2 tsp turmeric powder', '1 tsp coriander powder', '1/2 tsp red chilli powder (to taste)', 'Salt to taste'];
    const onionTomato = ['1 medium onion, finely chopped', '2 medium tomatoes, pureed', '1 tsp ginger-garlic paste'];

    switch (type) {
      case 'baked':
        ingredients = ['1 cup all-purpose flour', '1/2 cup sugar', '1/2 cup milk', '1/4 cup neutral oil or melted butter', '1/2 cup plain yogurt (eggless binder)', '1 tsp baking powder', '1/4 tsp baking soda', '1/2 tsp vanilla essence', ...found.map(x => x[2])];
        steps = [
          'Preheat oven to 175°C; grease or line a small baking tin.',
          'Whisk yogurt, sugar, oil, milk and vanilla until smooth.',
          'Sift flour, baking powder, baking soda and any dry flavourings; fold gently into the wet mixture.',
          'Transfer batter into the tin; bake until a skewer inserted in the centre comes out clean (around 25–35 minutes for a small cake).',
          'Cool before cutting. For cookies, shape the dough into portions and shorten baking time as appropriate.'
        ];
        break;
      case 'kheer':
        ingredients = ['1/4 cup rice (or chosen kheer base)', '500 ml milk', '2 tbsp sugar', '1/4 tsp cardamom powder', '1 tbsp chopped nuts', ...(main ? [mainIngredient] : [])];
        steps = [
          'Rinse rice or prepare the chosen base ingredient.',
          'Heat milk in a thick-bottomed pan; add rice/base and cook on low, stirring frequently.',
          'Simmer until the rice is tender and the milk thickens, then add sugar.',
          'Add cardamom and nuts; cook for another 2–3 minutes.',
          'Serve warm or chilled.'
        ];
        break;
      case 'curry':
        ingredients = [mainIngredient, ...additionalNamedIngredients, ...onionTomato, '2 tbsp cooking oil', ...spices, '1/2 tsp garam masala', '1/2 cup water (adjust as needed)', '2 tbsp fresh coriander leaves'];
        if (matches(n, /\b(butter|makhani|malai|shahi|cream)\b/)) ingredients.push('2 tbsp cream or milk', '1 tbsp butter');
        if (matches(n, /\b(kali mirch|pepper)\b/)) ingredients.push('1 tsp freshly crushed black pepper');
        if (matches(n, /\b(methi)\b/) && !main?.[1].includes('fenugreek')) ingredients.push('1 tsp kasuri methi');
        steps = [
          `Wash/prep ${core} appropriately; if using raw meat, keep it separate from ready-to-eat ingredients.`,
          'Heat oil in a heavy pan; cook chopped onion until golden, then sauté ginger-garlic paste.',
          'Add tomato puree, turmeric, coriander, chilli and salt. Cook until the masala thickens.',
          `Add ${core} and mix with the masala. Add a little water; simmer until fully cooked and tender.`,
          'Stir in garam masala and any cream/butter mentioned in the ingredients; adjust seasoning.',
          'Garnish with coriander and serve hot.'
        ];
        break;
      case 'dry':
        ingredients = [mainIngredient, ...additionalNamedIngredients, '1 medium onion, sliced', '1 chopped tomato', '1 tsp ginger-garlic paste', '1.5 tbsp cooking oil', ...spices, '1/2 tsp cumin seeds', '2 tbsp chopped coriander'];
        steps = [
          `Clean and cut ${core} into even-sized pieces for consistent cooking.`,
          'Heat oil; crackle cumin, then sauté onion and ginger-garlic paste.',
          'Add tomato, turmeric, chilli, coriander powder and salt; cook for a few minutes.',
          `Add ${core}; toss and cook covered or uncovered as appropriate until fully cooked.`,
          'Check texture and salt, finish with fresh coriander, and serve.'
        ];
        break;
      case 'rice':
        ingredients = ['1 cup basmati rice, rinsed', mainIngredient, ...additionalNamedIngredients, '1 onion, thinly sliced', '1 tsp ginger-garlic paste', '1 tbsp ghee or oil', '1 bay leaf', '2 cloves', '1 small cinnamon stick', '1/2 tsp cumin seeds', 'Salt to taste', '1.75 cups water (adjust to rice type)', '2 tbsp fresh mint or coriander'];
        if (matches(n, /\b(biryani)\b/)) ingredients.push('2 tbsp plain yogurt', '1 tsp biryani masala');
        steps = [
          'Rinse and soak rice for 15–20 minutes, then drain.',
          'Heat ghee or oil; fry whole spices and onion until fragrant.',
          `Add ${core}, ginger-garlic and spices; cook until the main ingredient is safely cooked or nearly cooked.`,
          'Add rice, measured water and salt; bring to a boil.',
          'Cover and cook on low until rice is tender; rest for 5 minutes before fluffing.',
          'Garnish with mint or coriander and serve hot.'
        ];
        break;
      case 'noodles':
        ingredients = ['180 g dry pasta or noodles', main ? mainIngredient : '1 cup mixed chopped vegetables', ...additionalNamedIngredients, '1 tbsp oil', '3 cloves garlic, finely chopped', '1 small onion, sliced', '1/2 cup bell pepper, sliced', '2 tbsp tomato sauce or stir-fry sauce (choose for the dish)', 'Salt and pepper to taste', '1 tsp mixed herbs or chilli flakes (optional)'];
        steps = [
          'Boil pasta/noodles according to package instructions until cooked, then drain.',
          'Heat oil and sauté garlic, onion and bell pepper.',
          `Add ${core === 'your main ingredient' ? 'the vegetables' : core} and cook to a safe, tender texture.`,
          'Add the appropriate sauce for the dish and toss well.',
          'Stir through cooked pasta/noodles and season. Serve hot.'
        ];
        break;
      case 'soup':
        ingredients = [mainIngredient, ...additionalNamedIngredients, '1 small onion, diced', '2 cloves garlic, minced', '1 tsp cooking oil or butter', '2 cups water or vegetable stock (chicken stock for chicken soup)', '1/4 tsp black pepper', 'Salt to taste', '1 tsp lemon juice (optional)'];
        steps = [
          `Wash and chop ${core} as needed.`,
          'Heat oil/butter, sauté onion and garlic until aromatic.',
          `Add ${core} and stock; simmer until the ingredients are completely cooked.`,
          'Blend if a smooth soup is desired, or leave chunky.',
          'Season, add lemon if desired and serve hot.'
        ];
        break;
      case 'starter':
        ingredients = [mainIngredient, ...additionalNamedIngredients, '2 tbsp thick yogurt (or a suitable dairy-free coating)', '1 tsp ginger-garlic paste', '1/2 tsp red chilli powder', '1/2 tsp cumin powder', '1/2 tsp garam masala', '1 tbsp lemon juice', '1 tbsp cooking oil', 'Salt to taste'];
        steps = [
          `Cut/prep ${core} in bite-sized portions.`,
          'Mix yogurt, ginger-garlic paste, spices, oil, lemon and salt.',
          `Coat ${core} and rest for 10–20 minutes when appropriate.`,
          'Grill, pan-sear or bake until evenly cooked; turn as needed.',
          'Serve with a suitable dip, onion and lemon.'
        ];
        break;
      case 'dal':
        ingredients = [matches(n, /\b(rajma|chana|chole)\b/) ? mainIngredient : '3/4 cup lentils (choose the dal variety)', '2 cups water (adjust as needed)', '1 small onion, chopped', '1 tomato, chopped', '1 tsp ginger-garlic paste', '1 tbsp ghee or oil', '1/2 tsp cumin seeds', ...spices, '1 tbsp fresh coriander'];
        steps = [
          'Rinse lentils/beans; soak beforehand if the chosen variety requires soaking.',
          'Cook in water until soft (beans must be fully cooked).',
          'Heat oil/ghee, add cumin, onion and ginger-garlic paste; sauté.',
          'Add tomato and dry spices; cook until fragrant.',
          'Combine cooked lentils with tempering; simmer to desired consistency.',
          'Finish with coriander, season to taste and serve.'
        ];
        break;
      case 'paratha':
        ingredients = ['1 cup whole wheat flour', main ? mainIngredient : '1/2 cup filling (select for the dish)', 'Water as needed for dough', '1 tbsp oil or ghee', '1/4 tsp salt', '1/4 tsp cumin or ajwain (optional)', '2 tbsp chopped coriander'];
        steps = [
          'Knead flour, salt and water into a soft dough; rest 10 minutes.',
          `Prepare ${core} as a finely chopped/cooked filling if this is a stuffed flatbread.`,
          'Divide dough and roll into circles; stuff and seal if making stuffed parathas.',
          'Roll gently and cook on a hot tawa, flipping until both sides are cooked.',
          'Brush with ghee/oil as desired and serve hot.'
        ];
        break;
      case 'bread':
        ingredients = ['4 slices bread / 2 buns / 2 wraps (choose for the dish)', main ? mainIngredient : '1 cup filling (choose for the dish)', '1 small onion, sliced', '1 small tomato, sliced', '1 tbsp butter or oil', '1 tbsp chutney, sauce or dressing', 'Salt and pepper to taste'];
        steps = [
          `Prepare ${core} filling and cook it fully if required.`,
          'Slice vegetables and spread sauce or chutney on the bread/buns/wrap.',
          'Arrange the filling and vegetables evenly.',
          'Toast, grill or assemble according to the dish.',
          'Serve immediately.'
        ];
        break;
      case 'dessert':
        ingredients = [main ? mainIngredient : '1 cup main dessert ingredient (choose for the dish)', '1 cup milk (or suitable alternative)', '2 tbsp sugar (adjust to taste)', '1 tbsp ghee or butter (if needed)', '1/4 tsp cardamom or vanilla', '1 tbsp chopped nuts (optional)'];
        steps = [
          `Prepare ${core} for the chosen sweet dish.`,
          'Warm milk or melt ghee/butter as appropriate for the recipe.',
          'Combine the prepared main ingredient with sugar and flavouring.',
          'Cook gently and stir until the desired texture is reached, or bake if this is a cake/cookie.',
          'Adjust sweetness, garnish and serve warm or chilled.'
        ];
        break;
      case 'salad':
        ingredients = [mainIngredient, '1 small cucumber, diced', '1 small tomato, diced', '1 tbsp lemon juice', '1/4 tsp roasted cumin powder', 'Salt and pepper to taste', '1 tbsp chopped coriander or mint'];
        steps = [
          `Wash and prepare ${core} (cook first if it is not safe to eat raw).`,
          'Chop other fresh ingredients into bite-sized pieces.',
          'Mix lemon, cumin, salt and pepper into a quick dressing.',
          'Combine everything and toss lightly.',
          'Taste and serve fresh or chilled as appropriate.'
        ];
        break;
      case 'tea':
        ingredients = ['1 cup water', '1 cup milk (optional for black tea/coffee)', '2 tsp tea leaves or coffee (as appropriate)', '2 tsp sugar or sweetener (optional)', ...(main ? [mainIngredient] : [])];
        steps = ['Heat water until hot.', 'Add tea/coffee and any chosen flavouring.', 'For milk tea, add milk and simmer briefly; for coffee, prepare using your preferred method.', 'Sweeten to taste, strain if needed, and serve hot.'];
        break;
      case 'drink':
        ingredients = [main ? mainIngredient : '1 cup fresh fruit or chosen main ingredient', '1 cup chilled water or milk (based on the drink)', '1–2 tsp sugar or honey (optional)', 'A few ice cubes', '1 tsp lemon juice (optional)'];
        steps = [`Wash and prepare ${core} as needed.`, 'Add the main ingredient, liquid and sweetener to a blender or shaker.', 'Blend or shake until smooth and combined.', 'Adjust thickness and sweetness; pour over ice and serve fresh.'];
        break;
      case 'dosa':
        ingredients = [matches(n, /\b(idli|dosa|uttapam)\b/) ? '2 cups ready fermented dosa/idli batter' : '1 cup flattened rice or semolina', ...(main ? [mainIngredient] : ['1/2 cup chopped vegetables']), '1 tbsp oil', '1/2 tsp mustard seeds', '1 tbsp curry leaves (optional)', 'Salt to taste'];
        steps = ['Prepare batter or flattened rice/semolina as needed.', 'Heat tawa or pan, add a little oil.', `Add ${core === 'your main ingredient' ? 'vegetables' : core} where appropriate and cook.`, 'Spread batter and cook until set (or stir-cook poha/upma until tender).', 'Serve hot with chutney or sambar.'];
        break;
      default: return null;
    }

    const isGeneric = !main;
    return {
      category: nutrition.category,
      dietType: nonVeg ? 'non-veg' : 'veg',
      time: nutrition.time + (nonVeg && type === 'curry' ? 15 : 0),
      servings: 2,
      kcal: nutrition.kcal, protein: nutrition.protein,
      carbs: nutrition.carbs, fat: nutrition.fat,
      ingredients: uniq(ingredients), steps: uniq(steps),
      source: 'estimated',
      message: isGeneric
        ? 'Free offline starter draft filled. This dish was not recognised exactly: replace generic ingredients, check steps, diet and nutrition before saving.'
        : 'Free offline draft filled from dish name. Quantities, nutrition and method are estimates — verify before saving.'
    };
  }

  window.ChefRecipeAutoFill = { createDraft };
}());
