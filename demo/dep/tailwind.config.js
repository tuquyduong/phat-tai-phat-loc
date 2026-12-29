import goc from '../../tailwind.config.js'
const N = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900], t = k => Object.fromEntries(N.map(n => [n, `rgb(var(--${k}-${n}) / <alpha-value>)`]))
const nut = { 500: 'rgb(var(--p-600) / <alpha-value>)', 600: 'rgb(var(--p-600) / <alpha-value>)', 700: 'rgb(var(--p-700) / <alpha-value>)' }
const colors = { gray: t('n'), slate: t('n'), purple: t('p'), violet: t('p'), indigo: t('p'), green: t('g'), emerald: t('g'), primary: t('p'), blue: t('b'), sky: t('b'), red: t('r'), pink: t('k'), amber: t('v'), orange: t('v'), yellow: t('v') }
const so = { green: { ...colors.green, ...nut }, emerald: { ...colors.emerald, 600: nut[600] }, purple: { ...colors.purple, ...nut }, red: { ...colors.red, 500: colors.red[600] }, blue: { ...colors.blue, 500: colors.blue[600] } }
const r = k => `var(--bo-${k})`
export default { ...goc, content: ['./src/**/*.{js,jsx}'], theme: { extend: { ...goc.theme.extend, colors, backgroundColor: so, borderColor: { green: { ...colors.green, 400: colors.primary[400], 500: nut[500], 600: nut[600] } }, ringColor: { green: { ...colors.green, 500: nut[500] } },
  borderRadius: { lg: r('lg'), xl: r('xl'), '2xl': r('2xl'), '3xl': r('3xl') }, boxShadow: { sm: 'var(--bong-sm)', md: 'var(--bong-md)', lg: 'var(--bong-lg)' } } }, plugins: [] }
