export const C = {
  bg:      '#0A0C10',
  surface: '#111318',
  bgg:    '#ffffff',
  card:    '#161A22',
  border:  '#1E2330',
  gold:    '#D4A843',
  red:      '#FF0000',
  goldDim: '#8A6B2A',
  teal:    '#2DD4BF',
  rose:    '#F43F5E',
  amber:   '#F59E0B',
  violet:  '#8B5CF6',
  sky:     '#38BDF8',
  text:    '#E8EAF0',
  muted:   '#6B7280',
  success: '#10B981',
  orange:  '#FB923C',
  pink:    '#E879F9',
}

export const CATEGORY_COLORS = {
  Food:          '#2DD4BF',
  Bills:         '#F43F5E',
  Entertainment: '#F59E0B',
  Medical:       '#10B981',
  Petrol:        '#38BDF8',
  Recharge:      '#8B5CF6',
  Rent:          '#FB923C',
  Shopping:      '#E879F9',
  Subscription:  '#A78BFA',
  Travel:        '#34D399',
  Savings:       '#D4A843',
  Salary:        '#D4A843',
  Freelance:     '#FCD34D',
}

export const CATEGORIES_EXPENSE = [
  'Food','Bills','Entertainment','Medical','Petrol',
  'Recharge','Rent','Shopping','Subscription','Travel'
]

export const PAYMENT_MODES = ['UPI','Net Banking','Card','Cash']

export const LOCATIONS = ['Kannur','Bangalore','Calicut','Chennai','Kochi','Trivandrum']

export const MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
]

export const fmt = (n) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(Math.abs(n ?? 0))

export const fmtK = (n) => {
  const v = Math.abs(n ?? 0)
  return v >= 100000 ? `₹${(v/100000).toFixed(1)}L`
       : v >= 1000   ? `₹${(v/1000).toFixed(1)}K`
       : `₹${v}`
}
