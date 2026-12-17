export type MenuItem = { name: string; note?: string; price: string; vegan?: boolean }
export type MenuSection = { title: string; glutenFree?: boolean; description?: string; items: MenuItem[] }

export const menu: MenuSection[] = [
  {
    title: 'Bánh mì',
    description:
      'Freshly made Vietnamese sandwich filled with coriander, cucumber, pickled carrot and daikon, chilli, spring onion with choices of filling:',
    items: [
      {
        name: 'Saigon special',
        note: 'Sliced braised pork, Vietnamese pork sausage, pork pâté, mayonnaise',
        price: '£12.50',
      },
      { name: 'Grilled marinated chicken thigh', price: '£11.50' },
      { name: 'Crispy 5 spice roasted pork belly', price: '£12.00' },
      { name: 'Lemongrass tofu, oyster mushroom & vegan pâté', price: '£11.50', vegan: true },
    ],
  },
  {
    title: 'Rice dish',
    glutenFree: true,
    description:
      'Fragrant jasmine rice served with sliced cucumber, pickled carrots and daikon and a sweet fish sauce dressing.',
    items: [
      { name: 'Crispy 5 spice roasted pork belly', price: '£14.00' },
      { name: 'Grilled marinated chicken thigh', price: '£13.50' },
      { name: 'Vietnamese style fried tofu and button mushroom in tomato sauce', price: '£13.00', vegan: true },
    ],
  },
  {
    title: 'Rice noodle salad',
    glutenFree: true,
    description:
      'Vermicelli noodles, shredded lettuce, cucumber, mint, pickled carrots and daikon, spring onion oil, roasted peanuts and a sweet fish sauce dressing.',
    items: [
      { name: 'Crispy 5 spice roasted pork belly', price: '£14.00' },
      { name: 'Grilled marinated chicken thigh', price: '£13.50' },
      { name: 'Lemongrass tofu and oyster mushroom', price: '£13.50', vegan: true },
    ],
  },
  {
    title: 'Phở – noodle soup',
    glutenFree: true,
    description: 'Aromatic broth, rice noodles, side of fresh herbs, beansprouts, lime, chilli & hoisin sauce',
    items: [
      { name: 'Slow cooked beef brisket', price: '£15.00' },
      { name: 'Rare beef', price: '£15.50' },
      { name: 'Tofu & oyster mushroom', price: '£14.00', vegan: true },
    ],
  },
  {
    title: 'Small bites',
    items: [
      { name: 'Pork and prawn spring rolls (3)', price: '£7.50' },
      { name: 'Vegetable spring rolls (3)', price: '£7.00', vegan: true },
      { name: 'Prawn crackers', price: '£2.50' },
    ],
  },
]

export const drinks: MenuSection[] = [
  {
    title: 'Coffee',
    description: 'Alternative vegan coconut milk available',
    items: [
      { name: 'Cà phê đen – black coffee', price: '£3.50' },
      { name: 'Cà phê phin – black drip filter coffee', price: '£3.80' },
      { name: 'Cà phê sữa nóng – condensed milk coffee', price: '£4.80' },
      { name: 'Cà phê sữa nóng – condensed milk coffee', price: '£5.30', vegan: true },
      { name: 'Cà phê sữa đá – condensed milk iced coffee', price: '£4.80' },
      { name: 'Cà phê sữa đá – condensed milk iced coffee', price: '£5.30', vegan: true },
      { name: 'Cà phê dừa – coconut milk coffee', price: '£5.60' },
      { name: 'Bạc xỉu – iced white coffee', price: '£5.00' },
      { name: 'Cà phê muối – iced salted cream coffee', price: '£5.00' },
    ],
  },
  {
    title: 'Tea',
    items: [
      { name: 'Green tea', price: '£2.90' },
      { name: 'Green tea for 2', price: '£4.50' },
    ],
  },
  {
    title: 'Cold drinks',
    items: [
      { name: 'Homemade lime iced tea', price: '£4.80' },
      { name: 'Saigon Beer', price: '£5.50' },
      { name: 'Foco fruit juice', price: '£2.50' },
      { name: 'Cawston Press fruit juice (orange, apple & pear)', price: '£1.80' },
      { name: 'Coke, Coke Zero', price: '£2.00' },
      { name: 'Bottled water', price: '£1.50' },
    ],
  },
]
